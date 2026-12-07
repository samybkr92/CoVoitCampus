from collections.abc import Iterable
from datetime import UTC, datetime, timedelta
from typing import Protocol

MIN_DEPARTURE_GAP = timedelta(hours=2)


class ScheduledRideLike(Protocol):
    id: object
    departure_at: datetime
    estimated_duration_min: int | None


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def effective_block_window(
    departure_at: datetime,
    estimated_duration_min: int | None,
) -> tuple[datetime, datetime]:
    """
    A driver's active ride blocks [departure_at, max(departure_at + duration, departure_at + 2h)).
    This enforces both:
      1. No two rides have departure times less than 2 hours apart.
      2. Longer rides (duration > 2h) cannot overlap a subsequent departure.
    """
    start = ensure_utc(departure_at)
    duration_end = start + timedelta(minutes=estimated_duration_min or 0)
    min_gap_end = start + MIN_DEPARTURE_GAP
    return start, max(duration_end, min_gap_end)


def rides_conflict(
    candidate_departure_at: datetime,
    candidate_duration_min: int | None,
    existing_departure_at: datetime,
    existing_duration_min: int | None,
) -> bool:
    cand_start, cand_end = effective_block_window(candidate_departure_at, candidate_duration_min)
    exist_start, exist_end = effective_block_window(existing_departure_at, existing_duration_min)
    return cand_start < exist_end and exist_start < cand_end


def find_conflicting_ride(
    candidate_departure_at: datetime,
    candidate_duration_min: int | None,
    existing_rides: Iterable[ScheduledRideLike],
    exclude_ride_id: object | None = None,
) -> ScheduledRideLike | None:
    for ride in existing_rides:
        if exclude_ride_id is not None and ride.id == exclude_ride_id:
            continue
        if rides_conflict(
            candidate_departure_at,
            candidate_duration_min,
            ride.departure_at,
            ride.estimated_duration_min,
        ):
            return ride
    return None
