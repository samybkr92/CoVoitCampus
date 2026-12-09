from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.booking import Booking
from app.models.enums import BookingStatus, RideStatus
from app.models.ride import Ride
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from app.schemas.user import UserPrivate, UserUpdate


def register_user(db: Session, payload: RegisterRequest) -> TokenResponse:
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise ConflictError("An account with this email already exists.", code="email_taken")

    user = User(
        display_name=payload.display_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        university=payload.university.strip() if payload.university else None,
        usual_departure_municipality=(
            payload.usual_departure_municipality.strip()
            if payload.usual_departure_municipality
            else None
        ),
        can_drive=bool(payload.can_drive),
        can_ride=bool(payload.can_ride),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    settings = get_settings()
    token = create_access_token(user.id)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.jwt_access_token_expire_minutes,
        user=UserPrivate.model_validate(user),
    )


def normalize_legacy_role(db: Session, user: User) -> User:
    """Resolve any legacy row where can_drive == can_ride into strict Driver XOR Passenger."""
    if bool(user.can_drive) == bool(user.can_ride):
        has_ride = db.scalar(select(Ride.id).where(Ride.driver_id == user.id).limit(1)) is not None
        is_driver = has_ride or ".driver@" in (user.email or "").lower()
        user.can_drive = is_driver
        user.can_ride = not is_driver
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


def login_user(db: Session, payload: LoginRequest) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.", code="invalid_credentials")

    normalize_legacy_role(db, user)
    settings = get_settings()
    token = create_access_token(user.id)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.jwt_access_token_expire_minutes,
        user=UserPrivate.model_validate(user),
    )


def update_current_user(db: Session, user: User, payload: UserUpdate) -> UserPrivate:
    data = payload.model_dump(exclude_unset=True)
    data.pop("role", None)

    if "can_drive" in data or "can_ride" in data:
        target_drive = bool(payload.can_drive)
        target_ride = bool(payload.can_ride)
        now = datetime.now(UTC)

        if bool(user.can_drive) and not target_drive:
            active_ride = db.scalar(
                select(Ride.id)
                .where(
                    Ride.driver_id == user.id,
                    Ride.status.in_([RideStatus.PUBLISHED, RideStatus.FULL]),
                    Ride.departure_at > now,
                )
                .limit(1)
            )
            if active_ride is not None:
                raise ConflictError(
                    "Cancel your active published rides before switching to Passenger.",
                    code="active_rides_prevent_role_switch",
                )

        if bool(user.can_ride) and not target_ride:
            active_booking = db.scalar(
                select(Booking.id)
                .join(Ride, Booking.ride_id == Ride.id)
                .where(
                    Booking.passenger_id == user.id,
                    Booking.status.in_([BookingStatus.PENDING, BookingStatus.ACCEPTED]),
                    Ride.departure_at > now,
                )
                .limit(1)
            )
            if active_booking is not None:
                raise ConflictError(
                    "Cancel your pending or confirmed bookings before switching to Driver.",
                    code="active_bookings_prevent_role_switch",
                )

        data["can_drive"] = target_drive
        data["can_ride"] = target_ride

    for field, value in data.items():
        setattr(user, field, value)
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserPrivate.model_validate(user)


def get_public_user(db: Session, user_id) -> User:
    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise NotFoundError("User not found.", code="user_not_found")
    return user
