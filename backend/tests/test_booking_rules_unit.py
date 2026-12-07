from datetime import UTC, datetime, timedelta

import pytest

from app.core.exceptions import ConflictError
from app.models.enums import BookingStatus, RideStatus
from app.services.booking_rules import (
    check_seat_availability,
    evaluate_passenger_cancellation,
    validate_booking_transition,
)


def test_valid_booking_state_transitions():
    validate_booking_transition(BookingStatus.PENDING, BookingStatus.ACCEPTED)
    validate_booking_transition(BookingStatus.PENDING, BookingStatus.REJECTED)
    validate_booking_transition(BookingStatus.PENDING, BookingStatus.CANCELLED)
    validate_booking_transition(BookingStatus.ACCEPTED, BookingStatus.CANCELLED)


@pytest.mark.parametrize(
    ("current", "target"),
    [
        (BookingStatus.REJECTED, BookingStatus.ACCEPTED),
        (BookingStatus.REJECTED, BookingStatus.PENDING),
        (BookingStatus.CANCELLED, BookingStatus.ACCEPTED),
        (BookingStatus.CANCELLED, BookingStatus.CANCELLED),
        (BookingStatus.ACCEPTED, BookingStatus.REJECTED),
        (BookingStatus.ACCEPTED, BookingStatus.PENDING),
    ],
)
def test_invalid_booking_state_transitions_raise_conflict(current, target):
    with pytest.raises(ConflictError):
        validate_booking_transition(current, target)


def test_seat_availability_guard():
    check_seat_availability(requested_seats=2, available_seats=2)
    with pytest.raises(ConflictError):
        check_seat_availability(requested_seats=3, available_seats=2)
    with pytest.raises(ConflictError):
        check_seat_availability(requested_seats=1, available_seats=0)


def test_passenger_cancellation_cutoff_policy():
    now = datetime(2027, 4, 1, 8, 0, tzinfo=UTC)
    # 90 min before departure -> accepted booking can cancel
    ok, _ = evaluate_passenger_cancellation(
        BookingStatus.ACCEPTED,
        RideStatus.PUBLISHED,
        now + timedelta(minutes=90),
        now=now,
    )
    assert ok is True

    # 45 min before departure -> accepted booking cannot self-cancel
    ok_late, _ = evaluate_passenger_cancellation(
        BookingStatus.ACCEPTED,
        RideStatus.PUBLISHED,
        now + timedelta(minutes=45),
        now=now,
    )
    assert ok_late is False

    # Pending booking can still cancel 30 min before departure
    ok_pending, _ = evaluate_passenger_cancellation(
        BookingStatus.PENDING,
        RideStatus.PUBLISHED,
        now + timedelta(minutes=30),
        now=now,
    )
    assert ok_pending is True
