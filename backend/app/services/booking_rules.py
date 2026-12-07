from datetime import UTC, datetime, timedelta

from app.core.exceptions import ConflictError
from app.models.enums import BookingStatus, RideStatus
from app.services.schedule_service import ensure_utc

CANCELLATION_CUTOFF = timedelta(minutes=60)

ALLOWED_BOOKING_TRANSITIONS: dict[BookingStatus, frozenset[BookingStatus]] = {
    BookingStatus.PENDING: frozenset(
        {BookingStatus.ACCEPTED, BookingStatus.REJECTED, BookingStatus.CANCELLED}
    ),
    BookingStatus.ACCEPTED: frozenset({BookingStatus.CANCELLED}),
    BookingStatus.REJECTED: frozenset(),
    BookingStatus.CANCELLED: frozenset(),
}


def validate_booking_transition(current: BookingStatus, target: BookingStatus) -> None:
    allowed = ALLOWED_BOOKING_TRANSITIONS.get(current, frozenset())
    if target not in allowed:
        raise ConflictError(
            f"Cannot transition booking from {current.value} to {target.value}.",
            code="invalid_booking_transition",
        )


def check_seat_availability(requested_seats: int, available_seats: int) -> None:
    if requested_seats < 1:
        raise ConflictError("At least 1 seat must be requested.", code="invalid_seat_count")
    if requested_seats > available_seats:
        raise ConflictError(
            f"Only {available_seats} seat(s) remaining on this ride; "
            f"cannot allocate {requested_seats}.",
            code="insufficient_seats",
        )


def evaluate_passenger_cancellation(
    booking_status: BookingStatus,
    ride_status: RideStatus,
    departure_at: datetime,
    now: datetime | None = None,
) -> tuple[bool, str]:
    """
    Determine whether a passenger can cancel a booking under the documented policy:
      - PENDING bookings can be cancelled anytime before the ride departs or is closed.
      - ACCEPTED bookings can be cancelled up to 60 minutes before departure.
      - REJECTED / CANCELLED are terminal states.
    """
    current_time = ensure_utc(now or datetime.now(UTC))
    dep_time = ensure_utc(departure_at)

    if booking_status in (BookingStatus.REJECTED, BookingStatus.CANCELLED):
        return False, f"Booking is already {booking_status.value.lower()}."

    if ride_status in (RideStatus.CANCELLED, RideStatus.COMPLETED):
        return False, f"Ride is already {ride_status.value.lower()}."

    if current_time >= dep_time:
        return False, "Cannot cancel after the ride departure time has passed."

    if booking_status == BookingStatus.PENDING:
        return True, "Pending requests can be cancelled anytime before departure."

    # booking_status == BookingStatus.ACCEPTED
    if dep_time - current_time < CANCELLATION_CUTOFF:
        return (
            False,
            "Accepted bookings cannot be cancelled online less than 60 minutes before departure.",
        )

    return True, "Accepted bookings may be cancelled up to 60 minutes before departure."
