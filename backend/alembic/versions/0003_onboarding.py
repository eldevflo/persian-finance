"""Add onboarding and income fields to users.

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-26
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("monthly_income", sa.BigInteger(), nullable=True))
    op.add_column("users", sa.Column("income_month_key", sa.String(), nullable=True))
    op.add_column(
        "users",
        sa.Column("onboarding_completed", sa.Boolean(), server_default="0", nullable=False),
    )


def downgrade() -> None:
    op.drop_column("users", "onboarding_completed")
    op.drop_column("users", "income_month_key")
    op.drop_column("users", "monthly_income")
