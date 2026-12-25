"""Pydantic v2 schemas for the Persian Finance API."""

from pydantic import BaseModel, model_validator


class RegisterIn(BaseModel):
    email: str | None = None
    phone: str | None = None
    password: str
    display_name: str | None = None

    @model_validator(mode="after")
    def require_email_or_phone(self) -> "RegisterIn":
        if not self.email and not self.phone:
            raise ValueError("At least one of email or phone is required.")
        return self


class LoginIn(BaseModel):
    identifier: str
    password: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: str | None
    phone: str | None
    display_name: str | None
    currency: str
    theme: str

    model_config = {"from_attributes": True}


class RefreshIn(BaseModel):
    refresh_token: str


class OtpRequestIn(BaseModel):
    phone: str


class OtpVerifyIn(BaseModel):
    phone: str
    code: str
