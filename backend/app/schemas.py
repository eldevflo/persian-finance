"""Pydantic v2 schemas for the Persian Finance API."""

import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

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
    monthly_income: int | None
    onboarding_completed: bool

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


class OnboardingIn(BaseModel):
    monthly_income: int | None = None
    catalog_ids: list[int] = []
    custom_categories: list[CategoryCreate] = []


class IncomeSyncIn(BaseModel):
    month_key: str
    occurred_on: datetime.date


# ---------------------------------------------------------------------------
# Transaction schemas
# ---------------------------------------------------------------------------


class TransactionIn(BaseModel):
    type: Literal["income", "expense"]
    amount: int = Field(..., gt=0, description="Positive integer in the currency's minor unit")
    category_id: int | None = None
    occurred_on: datetime.date
    note: str | None = None


class TransactionUpdate(BaseModel):
    type: Literal["income", "expense"] | None = None
    amount: int | None = Field(default=None, gt=0)
    category_id: int | None = None
    occurred_on: datetime.date | None = None
    note: str | None = None


class TransactionOut(BaseModel):
    id: int
    user_id: int
    type: str
    amount: int
    category_id: int | None
    occurred_on: datetime.date
    note: str | None
    recurring_expense_id: int | None = None
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class TransactionListOut(BaseModel):
    items: list[TransactionOut]
    total: int


# ---------------------------------------------------------------------------
# Recurring-expense schemas
# ---------------------------------------------------------------------------


class RecurringExpenseIn(BaseModel):
    name: str
    type: Literal["income", "expense"] = "expense"
    amount: int = Field(..., gt=0, description="Positive integer in the currency's minor unit")
    category_id: int | None = None
    day_of_month: int = Field(..., ge=1, le=31)
    # When omitted, the backend seeds the next occurrence on/after today.
    next_due_on: datetime.date | None = None


class RecurringExpenseUpdate(BaseModel):
    name: str | None = None
    type: Literal["income", "expense"] | None = None
    amount: int | None = Field(default=None, gt=0)
    category_id: int | None = None
    day_of_month: int | None = Field(default=None, ge=1, le=31)
    next_due_on: datetime.date | None = None
    active: bool | None = None


class RecurringExpenseOut(BaseModel):
    id: int
    user_id: int
    name: str
    type: str
    amount: int
    category_id: int | None
    frequency: str
    day_of_month: int
    next_due_on: datetime.date
    active: bool
    created_at: datetime.datetime

    model_config = {"from_attributes": True}


class DueRecurringOut(RecurringExpenseOut):
    """A due template; ``due_on`` mirrors ``next_due_on`` for clarity on the client."""

    due_on: datetime.date


class ConfirmRecurringIn(BaseModel):
    """Overrides applied when confirming a due cycle; all default to the template."""

    amount: int | None = Field(default=None, gt=0)
    category_id: int | None = None
    occurred_on: datetime.date | None = None
    note: str | None = None


# ---------------------------------------------------------------------------
# Summary schemas
# ---------------------------------------------------------------------------


class CategorySummaryItem(BaseModel):
    """Expense total for a single category (or the null-category placeholder)."""

    category_id: int | None
    name: str
    image_key: str
    color_key: str
    amount: int

    model_config = {"from_attributes": True}


class DaySummaryItem(BaseModel):
    """Income and expense totals for a single calendar day."""

    day: datetime.date
    income: int
    expense: int

    model_config = {"from_attributes": True}


class SummaryOut(BaseModel):
    income: int
    expense: int
    net: int
    by_category: list[CategorySummaryItem]
    by_day: list[DaySummaryItem]

    model_config = {"from_attributes": True}
