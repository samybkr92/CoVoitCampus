from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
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
        can_drive=payload.can_drive,
        can_ride=payload.can_ride,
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


def login_user(db: Session, payload: LoginRequest) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.", code="invalid_credentials")

    settings = get_settings()
    token = create_access_token(user.id)
    return TokenResponse(
        access_token=token,
        expires_in_minutes=settings.jwt_access_token_expire_minutes,
        user=UserPrivate.model_validate(user),
    )


def update_current_user(db: Session, user: User, payload: UserUpdate) -> UserPrivate:
    data = payload.model_dump(exclude_unset=True)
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
