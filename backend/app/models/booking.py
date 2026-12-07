from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Uuid,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import BookingStatus
from app.models.user import utcnow


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("seat_count >= 1 AND seat_count <= 8", name="ck_booking_seat_count"),
        CheckConstraint("base_fare_snapshot_dzd >= 0", name="ck_booking_base_fare"),
        CheckConstraint("comfort_surcharge_snapshot_dzd >= 0", name="ck_booking_comfort_surcharge"),
        CheckConstraint("total_fare_snapshot_dzd >= 0", name="ck_booking_total_fare"),
        Index("ix_bookings_ride_status", "ride_id", "status"),
        Index(
            "uq_bookings_active_ride_passenger",
            "ride_id",
            "passenger_id",
            unique=True,
            sqlite_where=text("status IN ('PENDING', 'ACCEPTED')"),
            postgresql_where=text("status IN ('PENDING', 'ACCEPTED')"),
        ),
    )

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    ride_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("rides.id", ondelete="CASCADE"), nullable=False, index=True
    )
    passenger_id: Mapped[UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )

    seat_count: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    front_seat_comfort: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    base_fare_snapshot_dzd: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    comfort_surcharge_snapshot_dzd: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    total_fare_snapshot_dzd: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    status: Mapped[BookingStatus] = mapped_column(
        Enum(BookingStatus, name="booking_status"),
        nullable=False,
        default=BookingStatus.PENDING,
        index=True,
    )
    passenger_note: Mapped[str | None] = mapped_column(String(300), nullable=True)

    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    decided_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    ride = relationship("Ride", back_populates="bookings")
    passenger = relationship("User", back_populates="bookings", foreign_keys=[passenger_id])

    def is_terminal(self) -> bool:
        return self.status in (BookingStatus.REJECTED, BookingStatus.CANCELLED)
