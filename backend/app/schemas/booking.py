from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.models.enums import BookingStatus, RideStatus
from app.schemas.common import ORMModel
from app.schemas.user import UserPublic


class BookingCreate(BaseModel):
    seat_count: int = Field(default=1, ge=1, le=8)
    front_seat_comfort: bool = False
    passenger_note: str | None = Field(default=None, max_length=300)

    @field_validator("passenger_note")
    @classmethod
    def clean_note(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class BookingRideSummary(ORMModel):
    id: UUID
    departure_location: str
    destination_campus: str
    departure_at: datetime
    available_seats: int
    initial_capacity: int
    status: RideStatus
    driver: UserPublic


class BookingRead(ORMModel):
    id: UUID
    ride_id: UUID
    passenger_id: UUID
    passenger: UserPublic
    seat_count: int
    front_seat_comfort: bool
    base_fare_snapshot_dzd: Decimal
    comfort_surcharge_snapshot_dzd: Decimal
    total_fare_snapshot_dzd: Decimal
    status: BookingStatus
    passenger_note: str | None = None
    requested_at: datetime
    decided_at: datetime | None = None
    cancelled_at: datetime | None = None
    updated_at: datetime
    ride: BookingRideSummary | None = None
    can_cancel: bool = False
    cancellation_policy_note: str = ""
