from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.common import ORMModel


class UserPublic(ORMModel):
    id: UUID
    display_name: str
    university: str | None = None
    usual_departure_municipality: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    can_drive: bool
    can_ride: bool


class UserPrivate(UserPublic):
    email: EmailStr
    created_at: datetime
    updated_at: datetime


class UserUpdate(BaseModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=80)
    university: str | None = Field(default=None, max_length=140)
    usual_departure_municipality: str | None = Field(default=None, max_length=120)
    avatar_url: str | None = Field(default=None, max_length=500)
    bio: str | None = Field(default=None, max_length=400)
    can_drive: bool | None = None
    can_ride: bool | None = None

    @field_validator("display_name", "university", "usual_departure_municipality", "bio")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned if cleaned else None

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
            raise ValueError("Avatar URL must start with http:// or https://")
        return cleaned
