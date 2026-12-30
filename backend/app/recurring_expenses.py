"""FastAPI router for /recurring-expenses.

A recurring expense is a saved template that nudges the user in-app when a cycle
is due (``next_due_on <= today``). Confirming creates a Transaction and advances
the pointer; skipping advances it without one. No scheduler is involved — "due"
is computed on demand from ``next_due_on``.
"""

import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import RecurringExpense, Transaction, User
from app.recurrence import advance_month, next_occurrence
from app.schemas import (
    ConfirmRecurringIn,
    DueRecurringOut,
    RecurringExpenseIn,
    RecurringExpenseOut,
    RecurringExpenseUpdate,
    TransactionOut,
)

router = APIRouter(prefix="/recurring-expenses", tags=["recurring-expenses"])


def _get_owned(
    recurring_expense_id: int, current_user: User, db: Session
) -> RecurringExpense:
    rec = (
        db.query(RecurringExpense)
        .filter(
            RecurringExpense.id == recurring_expense_id,
            RecurringExpense.user_id == current_user.id,
        )
        .first()
    )
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Recurring expense not found."
        )
    return rec


@router.get("", response_model=list[RecurringExpenseOut])
def list_recurring_expenses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RecurringExpense]:
    """Return the caller's templates, active ones first then by next due date."""
    return (
        db.query(RecurringExpense)
        .filter(RecurringExpense.user_id == current_user.id)
        .order_by(RecurringExpense.active.desc(), RecurringExpense.next_due_on.asc())
        .all()
    )


@router.get("/due", response_model=list[DueRecurringOut])
def list_due_recurring_expenses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DueRecurringOut]:
    """Return active templates whose cycle is due (``next_due_on <= today``)."""
    today = datetime.date.today()
    rows = (
        db.query(RecurringExpense)
        .filter(
            RecurringExpense.user_id == current_user.id,
            RecurringExpense.active.is_(True),
            RecurringExpense.next_due_on <= today,
        )
        .order_by(RecurringExpense.next_due_on.asc())
        .all()
    )
    return [
        DueRecurringOut.model_validate(
            {**RecurringExpenseOut.model_validate(r).model_dump(), "due_on": r.next_due_on}
        )
        for r in rows
    ]


@router.post("", response_model=RecurringExpenseOut, status_code=status.HTTP_201_CREATED)
def create_recurring_expense(
    body: RecurringExpenseIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecurringExpense:
    """Create a template. Defaults ``next_due_on`` to the next upcoming occurrence."""
    next_due = body.next_due_on or next_occurrence(body.day_of_month, datetime.date.today())
    rec = RecurringExpense(
        user_id=current_user.id,
        name=body.name,
        type=body.type,
        amount=body.amount,
        category_id=body.category_id,
        day_of_month=body.day_of_month,
        next_due_on=next_due,
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return rec


@router.patch("/{recurring_expense_id}", response_model=RecurringExpenseOut)
def update_recurring_expense(
    recurring_expense_id: int,
    body: RecurringExpenseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecurringExpense:
    """Partially update a template owned by the caller."""
    rec = _get_owned(recurring_expense_id, current_user, db)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(rec, field, value)
    db.commit()
    db.refresh(rec)
    return rec


@router.delete("/{recurring_expense_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recurring_expense(
    recurring_expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a template owned by the caller."""
    rec = _get_owned(recurring_expense_id, current_user, db)
    db.delete(rec)
    db.commit()


@router.post("/{recurring_expense_id}/confirm", response_model=TransactionOut)
def confirm_recurring_expense(
    recurring_expense_id: int,
    body: ConfirmRecurringIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Transaction:
    """Log this cycle as a Transaction and advance the pointer, atomically.

    Template values fill the transaction; any field in the body overrides them.
    """
    rec = _get_owned(recurring_expense_id, current_user, db)
    overrides = body.model_dump(exclude_unset=True)
    txn = Transaction(
        user_id=current_user.id,
        type=rec.type,
        amount=overrides.get("amount", rec.amount),
        category_id=overrides.get("category_id", rec.category_id),
        occurred_on=overrides.get("occurred_on", rec.next_due_on),
        note=overrides.get("note", rec.name),
        recurring_expense_id=rec.id,
    )
    rec.next_due_on = advance_month(rec.next_due_on, rec.day_of_month)
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.post("/{recurring_expense_id}/skip", response_model=RecurringExpenseOut)
def skip_recurring_expense(
    recurring_expense_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecurringExpense:
    """Advance the pointer to next cycle without creating a transaction."""
    rec = _get_owned(recurring_expense_id, current_user, db)
    rec.next_due_on = advance_month(rec.next_due_on, rec.day_of_month)
    db.commit()
    db.refresh(rec)
    return rec
