import math
from datetime import UTC, date, datetime, time
from decimal import Decimal
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.config import get_settings
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.models.booking import Booking
from app.models.enums import BookingStatus, RideStatus
from app.models.ride import Ride
from app.models.user import User
from app.schemas.common import PaginatedMeta
from app.schemas.ride import RideCreate, RideListResponse, RideRead, RideUpdate
from app.services.pricing_service import COMFORT_SURCHARGE_RATE, round_dzd
from app.services.routing_service import estimate_route, get_cached_route_geometry
from app.services.schedule_service import ensure_utc, find_conflicting_ride


def _serialize_ride(ride: Ride, route_geometry: dict | None = None) -> RideRead:
    base_fare = Decimal(ride.base_fare_dzd)
    comfort_surcharge = (
        round_dzd(base_fare * COMFORT_SURCHARGE_RATE) if ride.comfort_available else Decimal("0")
    )
    comfort_total = round_dzd(base_fare) + comfort_surcharge

    pending_count = sum(1 for b in ride.bookings if b.status == BookingStatus.PENDING)
    accepted_seats = sum(b.seat_count for b in ride.bookings if b.status == BookingStatus.ACCEPTED)

    return RideRead(
        id=ride.id,
        driver_id=ride.driver_id,
        driver=ride.driver,
        departure_location=ride.departure_location,
        departure_lat=ride.departure_lat,
        departure_lon=ride.departure_lon,
        destination_campus=ride.destination_campus,
        destination_lat=ride.destination_lat,
        destination_lon=ride.destination_lon,
        departure_at=ensure_utc(ride.departure_at),
        distance_km=ride.distance_km,
        estimated_duration_min=ride.estimated_duration_min,
        initial_capacity=ride.initial_capacity,
        available_seats=ride.available_seats,
        base_fare_dzd=base_fare,
        comfort_available=ride.comfort_available,
        comfort_surcharge_preview_dzd=comfort_surcharge,
        comfort_total_preview_dzd=comfort_total,
        notes=ride.notes,
        waypoints=ride.waypoints,
        status=ride.status,
        created_at=ensure_utc(ride.created_at),
        updated_at=ensure_utc(ride.updated_at),
        route_geometry=route_geometry,
        pending_requests_count=pending_count,
        accepted_seats_count=accepted_seats,
    )


def create_ride(db: Session, driver: User, payload: RideCreate) -> RideRead:
    if not driver.can_publish_rides():
        raise ForbiddenError(
            "Enable driver capability in your profile before publishing a ride.",
            code="driver_capability_disabled",
        )

    now = datetime.now(UTC)
    if payload.departure_at <= now:
        raise BadRequestError(
            "Departure date and time must be in the future.",
            code="departure_in_past",
        )

    distance_km: Decimal | None = None
    estimated_duration_min: int | None = None
    route_geometry: dict | None = None

    if (
        payload.departure_lat is not None
        and payload.departure_lon is not None
        and payload.destination_lat is not None
        and payload.destination_lon is not None
    ):
        estimate = estimate_route(
            db,
            payload.departure_lat,
            payload.departure_lon,
            payload.destination_lat,
            payload.destination_lon,
        )
        distance_km = estimate.distance_km
        estimated_duration_min = estimate.duration_min
        route_geometry = estimate.geometry_geojson

    # Lock driver row to serialize concurrent ride publications for the 2-hour conflict rule.
    db.execute(select(User).where(User.id == driver.id).with_for_update()).scalar_one()

    active_rides = db.scalars(
        select(Ride).where(
            Ride.driver_id == driver.id,
            Ride.status.in_([RideStatus.PUBLISHED, RideStatus.FULL]),
        )
    ).all()

    conflict = find_conflicting_ride(payload.departure_at, estimated_duration_min, active_rides)
    if conflict is not None:
        local_tz = ZoneInfo(get_settings().local_timezone)
        conflict_local = ensure_utc(conflict.departure_at).astimezone(local_tz)
        raise ConflictError(
            f"Schedule conflict: you already have an active ride from "
            f"{conflict.departure_location} to {conflict.destination_campus} at "
            f"{conflict_local.strftime('%Y-%m-%d %H:%M')}. "
            f"Rides must be at least 2 hours apart and cannot overlap.",
            code="driver_schedule_conflict",
        )

    initial_avail = (
        payload.available_seats if payload.available_seats is not None else payload.initial_capacity
    )
    ride = Ride(
        driver_id=driver.id,
        departure_location=payload.departure_location,
        departure_lat=payload.departure_lat,
        departure_lon=payload.departure_lon,
        destination_campus=payload.destination_campus,
        destination_lat=payload.destination_lat,
        destination_lon=payload.destination_lon,
        departure_at=payload.departure_at,
        distance_km=distance_km,
        estimated_duration_min=estimated_duration_min,
        initial_capacity=payload.initial_capacity,
        available_seats=initial_avail,
        base_fare_dzd=round_dzd(payload.base_fare_dzd),
        comfort_available=payload.comfort_available,
        notes=payload.notes.strip() if payload.notes else None,
        waypoints=payload.waypoints,
        status=RideStatus.PUBLISHED if initial_avail > 0 else RideStatus.FULL,
    )
    db.add(ride)
    db.commit()

    created = db.scalar(
        select(Ride)
        .options(joinedload(Ride.driver), selectinload(Ride.bookings))
        .where(Ride.id == ride.id)
    )
    return _serialize_ride(created, route_geometry=route_geometry)


def search_rides(
    db: Session,
    *,
    departure: str | None = None,
    destination: str | None = None,
    travel_date: date | None = None,
    seats: int = 1,
    time_from: time | None = None,
    time_to: time | None = None,
    max_price: Decimal | None = None,
    comfort_only: bool = False,
    include_full: bool = False,
    page: int = 1,
    limit: int = 12,
) -> RideListResponse:
    now = datetime.now(UTC)
    local_tz = ZoneInfo(get_settings().local_timezone)

    allowed_statuses = (
        [RideStatus.PUBLISHED, RideStatus.FULL] if include_full else [RideStatus.PUBLISHED]
    )
    stmt = (
        select(Ride)
        .options(joinedload(Ride.driver), selectinload(Ride.bookings))
        .where(Ride.status.in_(allowed_statuses), Ride.departure_at >= now)
    )
    if not include_full:
        stmt = stmt.where(Ride.available_seats >= seats)
    if departure:
        stmt = stmt.where(Ride.departure_location.ilike(f"%{departure.strip()}%"))
    if destination:
        stmt = stmt.where(Ride.destination_campus.ilike(f"%{destination.strip()}%"))
    if max_price is not None:
        stmt = stmt.where(Ride.base_fare_dzd <= max_price)
    if comfort_only:
        stmt = stmt.where(Ride.comfort_available.is_(True))

    if travel_date is not None:
        day_start_local = datetime.combine(travel_date, time.min, tzinfo=local_tz)
        day_end_local = datetime.combine(travel_date, time.max, tzinfo=local_tz)
        stmt = stmt.where(
            Ride.departure_at >= day_start_local.astimezone(UTC),
            Ride.departure_at <= day_end_local.astimezone(UTC),
        )

    stmt = stmt.order_by(Ride.departure_at.asc())
    rides = db.scalars(stmt).all()

    if time_from is not None or time_to is not None:
        filtered: list[Ride] = []
        for ride in rides:
            local_t = ensure_utc(ride.departure_at).astimezone(local_tz).time()
            if time_from is not None and local_t < time_from:
                continue
            if time_to is not None and local_t > time_to:
                continue
            filtered.append(ride)
        rides = filtered

    total = len(rides)
    pages = max(1, math.ceil(total / limit))
    offset = (page - 1) * limit
    paged = rides[offset : offset + limit]

    items = [_serialize_ride(ride) for ride in paged]
    return RideListResponse(
        items=items,
        meta=PaginatedMeta(total=total, page=page, limit=limit, pages=pages),
    )


def get_ride_detail(db: Session, ride_id: UUID) -> RideRead:
    ride = db.scalar(
        select(Ride)
        .options(joinedload(Ride.driver), selectinload(Ride.bookings))
        .where(Ride.id == ride_id)
    )
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")

    geometry = get_cached_route_geometry(
        db,
        ride.departure_lat,
        ride.departure_lon,
        ride.destination_lat,
        ride.destination_lon,
    )
    if geometry is None and ride.has_coordinates():
        estimate = estimate_route(
            db,
            ride.departure_lat,
            ride.departure_lon,
            ride.destination_lat,
            ride.destination_lon,
        )
        geometry = estimate.geometry_geojson

    return _serialize_ride(ride, route_geometry=geometry)


def list_driver_rides(db: Session, driver: User) -> list[RideRead]:
    rides = db.scalars(
        select(Ride)
        .options(joinedload(Ride.driver), selectinload(Ride.bookings))
        .where(Ride.driver_id == driver.id)
        .order_by(Ride.departure_at.desc())
    ).all()
    return [_serialize_ride(ride) for ride in rides]


def update_ride(db: Session, ride_id: UUID, driver: User, payload: RideUpdate) -> RideRead:
    ride = db.scalar(
        select(Ride)
        .options(joinedload(Ride.driver), selectinload(Ride.bookings))
        .where(Ride.id == ride_id)
        .with_for_update()
    )
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")
    if ride.driver_id != driver.id:
        raise ForbiddenError("Only the ride owner can edit this ride.", code="not_ride_owner")
    if not ride.is_active():
        raise ConflictError(
            f"Cannot edit a {ride.status.value.lower()} ride.",
            code="ride_not_editable",
        )

    active_bookings = [
        b for b in ride.bookings if b.status in (BookingStatus.PENDING, BookingStatus.ACCEPTED)
    ]
    accepted_bookings = [b for b in ride.bookings if b.status == BookingStatus.ACCEPTED]
    booked_seats = sum(b.seat_count for b in accepted_bookings)

    if (
        payload.base_fare_dzd is not None or payload.comfort_available is not None
    ) and active_bookings:
        raise ConflictError(
            "Cannot modify fare or comfort availability while pending or accepted bookings exist.",
            code="fare_locked_by_bookings",
        )

    if payload.departure_at is not None:
        if accepted_bookings:
            raise ConflictError(
                "Cannot reschedule departure time after bookings have been accepted. "
                "Cancel the ride instead.",
                code="reschedule_blocked_by_accepted_bookings",
            )
        if payload.departure_at <= datetime.now(UTC):
            raise BadRequestError(
                "Updated departure time must be in the future.",
                code="departure_in_past",
            )
        db.execute(select(User).where(User.id == driver.id).with_for_update()).scalar_one()
        other_rides = db.scalars(
            select(Ride).where(
                Ride.driver_id == driver.id,
                Ride.status.in_([RideStatus.PUBLISHED, RideStatus.FULL]),
                Ride.id != ride.id,
            )
        ).all()
        conflict = find_conflicting_ride(
            payload.departure_at, ride.estimated_duration_min, other_rides
        )
        if conflict is not None:
            raise ConflictError(
                "Schedule conflict: another active ride is within 2 hours or overlaps "
                "this departure.",
                code="driver_schedule_conflict",
            )
        ride.departure_at = payload.departure_at

    if payload.initial_capacity is not None:
        if payload.initial_capacity < booked_seats:
            raise ConflictError(
                f"Cannot reduce capacity to {payload.initial_capacity} because "
                f"{booked_seats} seat(s) are already accepted.",
                code="capacity_below_accepted",
            )
        ride.initial_capacity = payload.initial_capacity
        ride.available_seats = payload.initial_capacity - booked_seats
        ride.status = RideStatus.FULL if ride.available_seats == 0 else RideStatus.PUBLISHED

    if payload.base_fare_dzd is not None:
        ride.base_fare_dzd = round_dzd(payload.base_fare_dzd)
    if payload.comfort_available is not None:
        ride.comfort_available = payload.comfort_available
    if payload.notes is not None:
        ride.notes = payload.notes.strip() or None
    if payload.waypoints is not None:
        ride.waypoints = payload.waypoints

    db.add(ride)
    db.commit()
    db.refresh(ride)
    return get_ride_detail(db, ride.id)


def cancel_ride(db: Session, ride_id: UUID, driver: User) -> RideRead:
    ride = db.scalar(
        select(Ride).options(joinedload(Ride.driver)).where(Ride.id == ride_id).with_for_update()
    )
    if ride is None:
        raise NotFoundError("Ride not found.", code="ride_not_found")
    if ride.driver_id != driver.id:
        raise ForbiddenError("Only the ride owner can cancel this ride.", code="not_ride_owner")
    if ride.status == RideStatus.CANCELLED:
        raise ConflictError("This ride is already cancelled.", code="ride_already_cancelled")
    if ride.status == RideStatus.COMPLETED:
        raise ConflictError("Completed rides cannot be cancelled.", code="ride_completed")

    # Lock child bookings after locking parent Ride (canonical lock order).
    active_bookings = db.scalars(
        select(Booking)
        .where(
            Booking.ride_id == ride.id,
            Booking.status.in_([BookingStatus.PENDING, BookingStatus.ACCEPTED]),
        )
        .with_for_update()
    ).all()

    now = datetime.now(UTC)
    ride.status = RideStatus.CANCELLED
    for booking in active_bookings:
        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = now
        db.add(booking)

    db.add(ride)
    db.commit()
    return get_ride_detail(db, ride.id)


def count_driver_pending_requests(db: Session, driver_id: UUID) -> int:
    return int(
        db.scalar(
            select(func.count(Booking.id))
            .join(Ride, Booking.ride_id == Ride.id)
            .where(Ride.driver_id == driver_id, Booking.status == BookingStatus.PENDING)
        )
        or 0
    )
