from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import RideStatus
from app.models.user import utcnow


class Ride(Base):
    __tablename__ = "rides"
    __table_args__ = (
        CheckConstraint("initial_capacity >= 1 AND initial_capacity <= 8", name="ck_ride_cap"),
        CheckConstraint(
            "available_seats >= 0 AND available_seats <= initial_capacity",
            name="ck_ride_avail_seats",
        ),
        CheckConstraint("base_fare_dzd > 0", name="ck_ride_positive_fare"),
        CheckConstraint("distance_km IS NULL OR distance_km >= 0", name="ck_ride_nonneg_dist"),
        CheckConstraint(
            "estimated_duration_min IS NULL OR estimated_duration_min >= 0",
            name="ck_ride_nonneg_dur",
        ),
        Index("ix_rides_status_departure_at", "status", "departure_at"),
        Index("ix_rides_driver_status", "driver_id", "status"),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    driver_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    departure_location: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    departure_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    departure_lon: Mapped[float | None] = mapped_column(Float, nullable=True)

    destination_campus: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    destination_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    destination_lon: Mapped[float | None] = mapped_column(Float, nullable=True)

    departure_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )
    distance_km: Mapped[Decimal | None] = mapped_column(Numeric(8, 2), nullable=True)
    estimated_duration_min: Mapped[int | None] = mapped_column(Integer, nullable=True)

    initial_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    available_seats: Mapped[int] = mapped_column(Integer, nullable=False)
    base_fare_dzd: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    comfort_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    waypoints: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)

    status: Mapped[RideStatus] = mapped_column(
        Enum(RideStatus, name="ride_status"),
        nullable=False,
        default=RideStatus.PUBLISHED,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    driver = relationship("User", back_populates="rides_driven", foreign_keys=[driver_id])
    bookings = relationship(
        "Booking",
        back_populates="ride",
        cascade="all, delete-orphan",
        order_by="Booking.requested_at.desc()",
    )

    def has_coordinates(self) -> bool:
        return (
            self.departure_lat is not None
            and self.departure_lon is not None
            and self.destination_lat is not None
            and self.destination_lon is not None
        )

    def is_active(self) -> bool:
        return self.status in (RideStatus.PUBLISHED, RideStatus.FULL)
