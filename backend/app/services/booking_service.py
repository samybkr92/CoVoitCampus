from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.models.booking import Booking
from app.models.enums import BookingStatus, RideStatus
from app.models.ride import Ride
from app.models.user import User
from app.schemas.booking import BookingCreate, BookingRead, BookingRideSummary
from app.services.booking_rules import (
    check_seat_availability,
    evaluate_passenger_cancellation,
    validate_booking_transition,
)
from app.services.pricing_service import calculate_booking_fare
from app.services.schedule_service import ensure_utc


def _serialize_booking(booking: Booking) -> BookingRead:
    ride = booking.ride
    can_cancel = False
    policy_note = ""
    if ride is not None:
        can_cancel, policy_note = evaluate_passenger_cancellation(
            booking.status,
            ride.status,
            ride.departure_at,
        )

    ride_summary = (
        BookingRideSummary(
            id=ride.id,
            departure_location=ride.departure_location,
            destination_campus=ride.destination_campus,
            departure_at=ensure_utc(ride.departure_at),
            available_seats=ride.available_seats,
            initial_capacity=ride.initial_capacity,
            status=ride.status,
            driver=ride.driver,
        )
        if ride is not None
        else None
    )

    return BookingRead(
        id=booking.id,
        ride_id=booking.ride_id,
        passenger_id=booking.passenger_id,
        passenger=booking.passenger,
        seat_count=booking.seat_count,
        front_seat_comfort=booking.front_seat_comfort,
        base_fare_snapshot_dzd=booking.base_fare_snapshot_dzd,
        comfort_surcharge_snapshot_dzd=booking.comfort_surcharge_snapshot_dzd,
        total_fare_snapshot_dzd=booking.total_fare_snapshot_dzd,
        status=booking.status,
        passenger_note=booking.passenger_note,
        requested_at=ensure_utc(booking.requested_at),
        decided_at=ensure_utc(booking.decided_at) if booking.decided_at else None,
        cancelled_at=ensure_utc(booking.cancelled_at) if booking.cancelled_at else None,
        updated_at=ensure_utc(booking.updated_at),
        ride=ride_summary,
        can_cancel=can_cancel,
        cancellation_policy_note=policy_note,
    )


def _get_serialized_booking(db: Session, booking_id: UUID) -> BookingRead:
    loaded = db.scalar(
        select(Booking)
        .options(
            joinedload(Booking.passenger),
            joinedload(Booking.ride).joinedload(Ride.driver),
        )
        .where(Booking.id == booking_id)
    )
    return _serialize_booking(loaded)


def _lock_ride_and_booking(db: Session, booking_id: UUID) -> tuple[Ride, Booking]:
    """Lock Ride before Booking (canonical parent-child order) to avoid deadlocks."""
    ride_id = db.scalar(select(Booking.ride_id).where(Booking.id == booking_id))
    if ride_id is None:
        raise NotFoundError("Booking not found.", code="booking_not_found")

    ride = db.scalar(select(Ride).where(Ride.id == ride_id).with_for_update())
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")

    booking = db.scalar(select(Booking).where(Booking.id == booking_id).with_for_update())
    if booking is None:
        raise NotFoundError("Booking not found.", code="booking_not_found")
    return ride, booking


def create_booking_request(
    db: Session,
    ride_id: UUID,
    passenger: User,
    payload: BookingCreate,
) -> BookingRead:
    if not passenger.can_request_bookings():
        raise ForbiddenError(
            "Enable passenger capability in your profile before requesting a booking.",
            code="passenger_capability_disabled",
        )

    ride = db.scalar(select(Ride).options(joinedload(Ride.driver)).where(Ride.id == ride_id))
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")
    if ride.driver_id == passenger.id:
        raise BadRequestError(
            "You cannot book seats on your own ride.",
            code="cannot_book_own_ride",
        )
    if ride.status == RideStatus.CANCELLED:
        raise ConflictError("This ride has been cancelled.", code="ride_cancelled")
    if ride.status == RideStatus.COMPLETED or ensure_utc(ride.departure_at) <= datetime.now(UTC):
        raise ConflictError("This ride has already departed.", code="ride_departed")
    if ride.status == RideStatus.FULL or ride.available_seats == 0:
        raise ConflictError("This ride is currently full.", code="ride_full")

    if payload.front_seat_comfort and not ride.comfort_available:
        raise BadRequestError(
            "Front Seat Comfort is not offered on this ride.",
            code="comfort_not_offered",
        )

    check_seat_availability(payload.seat_count, ride.available_seats)

    existing_active = db.scalar(
        select(Booking).where(
            Booking.ride_id == ride_id,
            Booking.passenger_id == passenger.id,
            Booking.status.in_([BookingStatus.PENDING, BookingStatus.ACCEPTED]),
        )
    )
    if existing_active is not None:
        raise ConflictError(
            "You already have an active booking request for this ride.",
            code="duplicate_active_booking",
        )

    fare = calculate_booking_fare(
        ride.base_fare_dzd,
        payload.seat_count,
        payload.front_seat_comfort,
    )

    booking = Booking(
        ride_id=ride.id,
        passenger_id=passenger.id,
        seat_count=payload.seat_count,
        front_seat_comfort=payload.front_seat_comfort,
        base_fare_snapshot_dzd=fare.base_fare_total_dzd,
        comfort_surcharge_snapshot_dzd=fare.comfort_surcharge_dzd,
        total_fare_snapshot_dzd=fare.total_fare_dzd,
        status=BookingStatus.PENDING,
        passenger_note=payload.passenger_note.strip() if payload.passenger_note else None,
    )
    db.add(booking)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(
            "You already have an active booking request for this ride.",
            code="duplicate_active_booking",
        ) from exc

    return _get_serialized_booking(db, booking.id)


def list_my_bookings(db: Session, passenger: User) -> list[BookingRead]:
    bookings = db.scalars(
        select(Booking)
        .options(
            joinedload(Booking.passenger),
            joinedload(Booking.ride).joinedload(Ride.driver),
        )
        .where(Booking.passenger_id == passenger.id)
        .order_by(Booking.requested_at.desc())
    ).all()
    return [_serialize_booking(b) for b in bookings]


def list_ride_bookings(db: Session, ride_id: UUID, driver: User) -> list[BookingRead]:
    ride = db.scalar(select(Ride).where(Ride.id == ride_id))
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")
    if ride.driver_id != driver.id:
        raise ForbiddenError(
            "Only the ride owner can view booking requests for this ride.",
            code="not_ride_owner",
        )

    bookings = db.scalars(
        select(Booking)
        .options(
            joinedload(Booking.passenger),
            joinedload(Booking.ride).joinedload(Ride.driver),
        )
        .where(Booking.ride_id == ride_id)
        .order_by(Booking.requested_at.desc())
    ).all()
    return [_serialize_booking(b) for b in bookings]


def accept_booking(db: Session, booking_id: UUID, driver: User) -> BookingRead:
    ride, booking = _lock_ride_and_booking(db, booking_id)

    if ride.driver_id != driver.id:
        raise ForbiddenError(
            "Only the ride driver can accept booking requests.",
            code="not_ride_owner",
        )

    validate_booking_transition(booking.status, BookingStatus.ACCEPTED)

    if ride.status == RideStatus.CANCELLED:
        raise ConflictError("Cannot accept bookings on a cancelled ride.", code="ride_cancelled")
    if ride.status == RideStatus.COMPLETED or ensure_utc(ride.departure_at) <= datetime.now(UTC):
        raise ConflictError("Cannot accept bookings after departure.", code="ride_departed")

    check_seat_availability(booking.seat_count, ride.available_seats)

    # Atomic conditional seat decrement inside the transaction.
    result = db.execute(
        update(Ride)
        .where(
            Ride.id == ride.id,
            Ride.available_seats >= booking.seat_count,
            Ride.status == RideStatus.PUBLISHED,
        )
        .values(available_seats=Ride.available_seats - booking.seat_count)
    )
    if result.rowcount != 1:
        db.rollback()
        raise ConflictError(
            "Seat availability changed concurrently; not enough seats remain.",
            code="concurrent_seat_conflict",
        )

    db.refresh(ride)
    if ride.available_seats == 0:
        ride.status = RideStatus.FULL
        db.add(ride)

    # Freeze authoritative fare snapshot on confirmation.
    fare = calculate_booking_fare(
        ride.base_fare_dzd,
        booking.seat_count,
        booking.front_seat_comfort,
    )
    booking.base_fare_snapshot_dzd = fare.base_fare_total_dzd
    booking.comfort_surcharge_snapshot_dzd = fare.comfort_surcharge_dzd
    booking.total_fare_snapshot_dzd = fare.total_fare_dzd
    booking.status = BookingStatus.ACCEPTED
    booking.decided_at = datetime.now(UTC)
    db.add(booking)

    db.commit()
    return _get_serialized_booking(db, booking.id)


def reject_booking(db: Session, booking_id: UUID, driver: User) -> BookingRead:
    ride, booking = _lock_ride_and_booking(db, booking_id)

    if ride.driver_id != driver.id:
        raise ForbiddenError(
            "Only the ride driver can reject booking requests.",
            code="not_ride_owner",
        )

    validate_booking_transition(booking.status, BookingStatus.REJECTED)

    booking.status = BookingStatus.REJECTED
    booking.decided_at = datetime.now(UTC)
    db.add(booking)
    db.commit()
    return _get_serialized_booking(db, booking.id)


def cancel_booking(db: Session, booking_id: UUID, passenger: User) -> BookingRead:
    ride, booking = _lock_ride_and_booking(db, booking_id)

    if booking.passenger_id != passenger.id:
        raise ForbiddenError(
            "You can only cancel your own bookings.",
            code="not_booking_owner",
        )

    if booking.is_terminal():
        raise ConflictError(
            f"Booking is already {booking.status.value.lower()}.",
            code="invalid_booking_transition",
        )
    validate_booking_transition(booking.status, BookingStatus.CANCELLED)

    can_cancel, reason = evaluate_passenger_cancellation(
        booking.status,
        ride.status,
        ride.departure_at,
    )
    if not can_cancel:
        raise ConflictError(reason, code="cancellation_policy_violation")

    previous_status = booking.status
    now = datetime.now(UTC)

    # Transition booking status conditionally to guarantee single seat restoration.
    booking_update = db.execute(
        update(Booking)
        .where(
            Booking.id == booking.id,
            Booking.status == previous_status,
        )
        .values(status=BookingStatus.CANCELLED, cancelled_at=now)
    )
    if booking_update.rowcount != 1:
        db.rollback()
        raise ConflictError(
            "Booking state changed concurrently; cancellation aborted.",
            code="concurrent_cancellation_conflict",
        )

    if previous_status == BookingStatus.ACCEPTED:
        seat_restore = db.execute(
            update(Ride)
            .where(
                Ride.id == ride.id,
                Ride.available_seats + booking.seat_count <= Ride.initial_capacity,
            )
            .values(available_seats=Ride.available_seats + booking.seat_count)
        )
        if seat_restore.rowcount != 1:
            db.rollback()
            raise ConflictError(
                "Could not restore ride seats safely.",
                code="seat_restoration_error",
            )
        db.refresh(ride)
        if ride.status == RideStatus.FULL and ride.available_seats > 0:
            ride.status = RideStatus.PUBLISHED
            db.add(ride)

    db.commit()
    return _get_serialized_booking(db, booking.id)
