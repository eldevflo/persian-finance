"""FastAPI router for GET /summary — aggregated totals by date range."""

import datetime
from collections import defaultdict

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User
from app.schemas import CategorySummaryItem, DaySummaryItem, SummaryOut

router = APIRouter(prefix="/summary", tags=["summary"])

# Placeholder values used when a transaction has no category.
_NULL_CATEGORY_NAME = "Uncategorized"
_NULL_CATEGORY_IMAGE_KEY = ""
_NULL_CATEGORY_COLOR_KEY = ""


@router.get("", response_model=SummaryOut)
def get_summary(
    from_date: datetime.date = Query(..., alias="from"),
    to_date: datetime.date = Query(..., alias="to"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SummaryOut:
    """Return aggregated income/expense summary for the caller in [from, to].

    - `income`: sum of all income transactions in the range.
    - `expense`: sum of all expense transactions in the range.
    - `net`: income - expense.
    - `by_category`: expense totals grouped by category (category_id=None for
      uncategorized transactions — represented with a placeholder name so the
      frontend can still display/group them).
    - `by_day`: one entry per calendar day that has at least one transaction,
      with per-day income and expense sums. Days are plain Gregorian dates so
      the frontend can freely convert to Jalali for display.
    """
    transactions = (
        db.query(Transaction)
        .filter(
            Transaction.user_id == current_user.id,
            Transaction.occurred_on >= from_date,
            Transaction.occurred_on <= to_date,
        )
        .all()
    )

    total_income = 0
    total_expense = 0

    # category_id -> {amount, name, image_key, color_key}
    cat_expense: dict[int | None, dict] = defaultdict(lambda: {"amount": 0})

    # date -> {income, expense}
    day_map: dict[datetime.date, dict] = defaultdict(lambda: {"income": 0, "expense": 0})

    for txn in transactions:
        if txn.type == "income":
            total_income += txn.amount
            day_map[txn.occurred_on]["income"] += txn.amount
        else:  # "expense"
            total_expense += txn.amount
            day_map[txn.occurred_on]["expense"] += txn.amount
            cat_expense[txn.category_id]["amount"] += txn.amount

    # Resolve category metadata for the by_category list.
    # Fetch all referenced (non-null) category IDs in one query.
    referenced_ids = {cid for cid in cat_expense if cid is not None}
    if referenced_ids:
        categories: list[Category] = (
            db.query(Category).filter(Category.id.in_(referenced_ids)).all()
        )
        cat_meta = {c.id: c for c in categories}
    else:
        cat_meta = {}

    by_category: list[CategorySummaryItem] = []
    for cat_id, agg in cat_expense.items():
        if cat_id is None:
            item = CategorySummaryItem(
                category_id=None,
                name=_NULL_CATEGORY_NAME,
                image_key=_NULL_CATEGORY_IMAGE_KEY,
                color_key=_NULL_CATEGORY_COLOR_KEY,
                amount=agg["amount"],
            )
        else:
            cat = cat_meta.get(cat_id)
            item = CategorySummaryItem(
                category_id=cat_id,
                name=cat.name if cat else "",
                image_key=cat.image_key if cat else "",
                color_key=cat.color_key if cat else "",
                amount=agg["amount"],
            )
        by_category.append(item)

    by_day: list[DaySummaryItem] = [
        DaySummaryItem(day=day, income=totals["income"], expense=totals["expense"])
        for day, totals in sorted(day_map.items())
    ]

    return SummaryOut(
        income=total_income,
        expense=total_expense,
        net=total_income - total_expense,
        by_category=by_category,
        by_day=by_day,
    )
