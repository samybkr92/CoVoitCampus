from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    detail: ErrorDetail


class MessageResponse(BaseModel):
    message: str


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class FareBreakdown(BaseModel):
    seat_count: int
    unit_base_fare_dzd: Decimal
    base_fare_total_dzd: Decimal
    front_seat_comfort: bool
    comfort_surcharge_dzd: Decimal
    total_fare_dzd: Decimal
    currency: str = "DZD"
    rounding_rule: str = "ROUND_HALF_UP to nearest integer DZD"
    comfort_note: str = "Front Seat Comfort adds +25% of one base seat fare when selected."


class PaginatedMeta(BaseModel):
    total: int
    page: int
    limit: int
    pages: int


class TimestampedID(ORMModel):
    id: UUID
    created_at: datetime
    updated_at: datetime
