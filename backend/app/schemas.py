"""Pydantic v2 schemas for the Persian Finance API."""

from typing import Literal

from pydantic import BaseModel, model_validator

_ALLOWED_CURRENCIES = {"IRR", "TOMAN", "CAD", "USD"}
_ALLOWED_THEMES = {"light", "dark", "system"}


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


class MeUpdate(BaseModel):
    display_name: str | None = None
    currency: Literal["IRR", "TOMAN", "CAD", "USD"] | None = None
    theme: Literal["light", "dark", "system"] | None = None


# ---------------------------------------------------------------------------
# Category schemas
# ---------------------------------------------------------------------------


class CategoryOut(BaseModel):
    id: int
    user_id: int | None
    name: str
    image_key: str
    color_key: str
    kind: str

    model_config = {"from_attributes": True}


class CategoryCreate(BaseModel):
    name: str
    image_key: str
    color_key: str
    kind: Literal["income", "expense"]


class CategoryUpdate(BaseModel):
    name: str | None = None
    image_key: str | None = None
    color_key: str | None = None
    kind: Literal["income", "expense"] | None = None
