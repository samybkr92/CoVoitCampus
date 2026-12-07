from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import uuid4

from app.services.schedule_service import find_conflicting_ride, rides_conflict


@dataclass
class DummyRide:
    id: object
    departure_at: datetime
    estimated_duration_min: int | None = None


def test_two_hour_conflict_blocks_rides_less_than_two_hours_apart():
    base = datetime(2027, 3, 15, 8, 0, tzinfo=UTC)
    # 1h59m after base -> conflict
    assert rides_conflict(base + timedelta(hours=1, minutes=59), 30, base, 30) is True
    # 1h30m before base -> conflict
    assert rides_conflict(base - timedelta(hours=1, minutes=30), 30, base, 30) is True


def test_two_hour_conflict_allows_rides_exactly_two_hours_apart():
    base = datetime(2027, 3, 15, 8, 0, tzinfo=UTC)
    assert rides_conflict(base + timedelta(hours=2), 30, base, 30) is False
    assert rides_conflict(base - timedelta(hours=2), 30, base, 30) is False


def test_long_duration_ride_prevents_overlap_beyond_two_hours():
    base = datetime(2027, 3, 15, 8, 0, tzinfo=UTC)
    # Existing ride takes 3 hours (08:00 -> 11:00). Starting at 10:30 overlaps!
    assert rides_conflict(base + timedelta(hours=2, minutes=30), 45, base, 180) is True
    # Starting at 11:00 does not overlap
    assert rides_conflict(base + timedelta(hours=3), 45, base, 180) is False


def test_find_conflicting_ride_ignores_self_when_editing():
    ride_id = uuid4()
    base = datetime(2027, 3, 15, 8, 0, tzinfo=UTC)
    existing = [DummyRide(id=ride_id, departure_at=base, estimated_duration_min=30)]

    assert (
        find_conflicting_ride(base + timedelta(minutes=30), 30, existing, exclude_ride_id=ride_id)
        is None
    )
    assert find_conflicting_ride(base + timedelta(minutes=30), 30, existing) is not None
