from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.schemas.user import UserPrivate


class RegisterRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    university: str | None = Field(default=None, max_length=140)
    usual_departure_municipality: str | None = Field(default=None, max_length=120)
    role: Literal["DRIVER", "PASSENGER"] | None = None
    can_drive: bool | None = None
    can_ride: bool | None = None

    @field_validator("display_name")
    @classmethod
    def strip_name(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Display name must contain at least 2 characters.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @model_validator(mode="after")
    def validate_single_role(self) -> "RegisterRequest":
        if self.can_drive is True and self.can_ride is True:
            raise ValueError("You cannot register as both Driver and Passenger at the same time.")
        if self.can_drive is False and self.can_ride is False:
            raise ValueError("Choose one account role: Driver or Passenger.")

        if self.role == "DRIVER":
            if self.can_ride is True or self.can_drive is False:
                raise ValueError("Role 'DRIVER' conflicts with passenger capability flags.")
            self.can_drive = True
            self.can_ride = False
        elif self.role == "PASSENGER":
            if self.can_drive is True or self.can_ride is False:
                raise ValueError("Role 'PASSENGER' conflicts with driver capability flags.")
            self.can_drive = False
            self.can_ride = True
        elif self.can_drive is True:
            self.can_drive = True
            self.can_ride = False
            self.role = "DRIVER"
        else:
            self.can_drive = False
            self.can_ride = True
            self.role = "PASSENGER"
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_minutes: int
    user: UserPrivate
