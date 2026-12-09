from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, computed_field, field_validator, model_validator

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

    @computed_field
    @property
    def role(self) -> Literal["DRIVER", "PASSENGER"]:
        return "DRIVER" if self.can_drive and not self.can_ride else "PASSENGER"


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
    role: Literal["DRIVER", "PASSENGER"] | None = None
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

    @model_validator(mode="after")
    def validate_single_role(self) -> "UserUpdate":
        if self.can_drive is True and self.can_ride is True:
            raise ValueError(
                "You cannot act as both Driver and Passenger at the same time. Choose one role."
            )
        if self.can_drive is False and self.can_ride is False:
            raise ValueError("Keep one active role: Driver or Passenger.")

        if self.role == "DRIVER":
            if self.can_ride is True or self.can_drive is False:
                raise ValueError("Role 'DRIVER' conflicts with capability flags.")
            self.can_drive = True
            self.can_ride = False
        elif self.role == "PASSENGER":
            if self.can_drive is True or self.can_ride is False:
                raise ValueError("Role 'PASSENGER' conflicts with capability flags.")
            self.can_drive = False
            self.can_ride = True
        elif self.can_drive is not None or self.can_ride is not None:
            # Normalize single-flag switches cleanly so can_drive XOR can_ride always holds
            target_drive = (
                bool(self.can_drive) if self.can_drive is not None else not bool(self.can_ride)
            )
            self.can_drive = target_drive
            self.can_ride = not target_drive
        return self
