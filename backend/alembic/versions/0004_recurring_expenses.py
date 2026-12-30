"""Add recurring_expenses table and transactions.recurring_expense_id.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-28
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "recurring_expenses",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("type", sa.String(length=10), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=True),
        sa.Column("frequency", sa.String(length=10), server_default="monthly", nullable=False),
        sa.Column("day_of_month", sa.Integer(), nullable=False),
        sa.Column("next_due_on", sa.Date(), nullable=False),
        sa.Column("active", sa.Boolean(), server_default="1", nullable=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="SET NULL"),
    )
    with op.batch_alter_table("transactions") as batch_op:
        batch_op.add_column(
            sa.Column("recurring_expense_id", sa.Integer(), nullable=True)
        )
        batch_op.create_foreign_key(
            "fk_transactions_recurring_expense_id",
            "recurring_expenses",
            ["recurring_expense_id"],
            ["id"],
            ondelete="SET NULL",
        )


def downgrade() -> None:
    with op.batch_alter_table("transactions") as batch_op:
        batch_op.drop_constraint(
            "fk_transactions_recurring_expense_id", type_="foreignkey"
        )
        batch_op.drop_column("recurring_expense_id")
    op.drop_table("recurring_expenses")
