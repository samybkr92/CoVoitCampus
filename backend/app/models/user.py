from datetime import UTC, datetime
from uuid import UUID, uuid4

from sqlalchemy import Boolean, DateTime, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid4)
    display_name: Mapped[str] = mapped_column(String(80), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)

    # Exclusive active role: Passenger (default) OR Driver (can_drive XOR can_ride)
    can_drive: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    can_ride: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    university: Mapped[str | None] = mapped_column(String(140), nullable=True)
    usual_departure_municipality: Mapped[str | None] = mapped_column(String(120), nullable=True)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    bio: Mapped[str | None] = mapped_column(String(400), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    rides_driven = relationship(
        "Ride",
        back_populates="driver",
        foreign_keys="Ride.driver_id",
        cascade="all, delete-orphan",
    )
    bookings = relationship(
        "Booking",
        back_populates="passenger",
        foreign_keys="Booking.passenger_id",
        cascade="all, delete-orphan",
    )

    @property
    def role(self) -> str:
        return "DRIVER" if bool(self.can_drive) and not bool(self.can_ride) else "PASSENGER"

    def can_publish_rides(self) -> bool:
        return bool(self.can_drive) and not bool(self.can_ride)

    def can_request_bookings(self) -> bool:
        return bool(self.can_ride) and not bool(self.can_drive)
