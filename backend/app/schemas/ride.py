from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field, field_validator, model_validator

from app.models.enums import RideStatus
from app.schemas.common import ORMModel, PaginatedMeta
from app.schemas.user import UserPublic

WaypointStr = Annotated[str, Field(min_length=1, max_length=120)]


def _normalize_waypoints(value: list[str] | None) -> list[str] | None:
    if value is None:
        return None
    cleaned = [item.strip() for item in value if item and item.strip()]
    return cleaned or None


class RideCreate(BaseModel):
    departure_location: str = Field(min_length=2, max_length=160)
    departure_lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    departure_lon: float | None = Field(default=None, ge=-180.0, le=180.0)

    destination_campus: str = Field(min_length=2, max_length=160)
    destination_lat: float | None = Field(default=None, ge=-90.0, le=90.0)
    destination_lon: float | None = Field(default=None, ge=-180.0, le=180.0)

    departure_at: datetime
    initial_capacity: int = Field(ge=1, le=8)
    available_seats: int | None = Field(default=None, ge=1, le=8)
    base_fare_dzd: Decimal = Field(gt=Decimal("0"), le=Decimal("50000"))
    comfort_available: bool = True
    notes: str | None = Field(default=None, max_length=600)
    waypoints: list[WaypointStr] | None = Field(default=None, max_length=6)

    @field_validator("departure_location", "destination_campus")
    @classmethod
    def clean_location(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Location name must be at least 2 characters.")
        return cleaned

    @field_validator("departure_at")
    @classmethod
    def normalize_departure_at(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    @field_validator("waypoints")
    @classmethod
    def clean_waypoints(cls, value: list[str] | None) -> list[str] | None:
        return _normalize_waypoints(value)

    @model_validator(mode="after")
    def validate_consistency(self) -> "RideCreate":
        if (self.departure_lat is None) != (self.departure_lon is None):
            raise ValueError("Both departure_lat and departure_lon must be provided together.")
        if (self.destination_lat is None) != (self.destination_lon is None):
            raise ValueError("Both destination_lat and destination_lon must be provided together.")
        if self.available_seats is not None and self.available_seats > self.initial_capacity:
            raise ValueError("Available seats cannot exceed initial capacity.")
        return self


class RideUpdate(BaseModel):
    departure_at: datetime | None = None
    initial_capacity: int | None = Field(default=None, ge=1, le=8)
    base_fare_dzd: Decimal | None = Field(default=None, gt=Decimal("0"), le=Decimal("50000"))
    comfort_available: bool | None = None
    notes: str | None = Field(default=None, max_length=600)
    waypoints: list[WaypointStr] | None = Field(default=None, max_length=6)

    @field_validator("departure_at")
    @classmethod
    def normalize_departure_at(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    @field_validator("waypoints")
    @classmethod
    def clean_waypoints(cls, value: list[str] | None) -> list[str] | None:
        return _normalize_waypoints(value)


class RideRead(ORMModel):
    id: UUID
    driver_id: UUID
    driver: UserPublic
    departure_location: str
    departure_lat: float | None = None
    departure_lon: float | None = None
    destination_campus: str
    destination_lat: float | None = None
    destination_lon: float | None = None
    departure_at: datetime
    distance_km: Decimal | None = None
    estimated_duration_min: int | None = None
    initial_capacity: int
    available_seats: int
    base_fare_dzd: Decimal
    comfort_available: bool
    comfort_surcharge_preview_dzd: Decimal
    comfort_total_preview_dzd: Decimal
    notes: str | None = None
    waypoints: list[str] | None = None
    status: RideStatus
    created_at: datetime
    updated_at: datetime
    route_geometry: dict | None = None
    pending_requests_count: int = 0
    accepted_seats_count: int = 0


class RideListResponse(BaseModel):
    items: list[RideRead]
    meta: PaginatedMeta
