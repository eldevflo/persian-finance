"""FastAPI router for /transactions — CRUD with filters and pagination."""

import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Transaction, User
from app.schemas import TransactionIn, TransactionListOut, TransactionOut, TransactionUpdate

router = APIRouter(prefix="/transactions", tags=["transactions"])


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    body: TransactionIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Transaction:
    """Create a new transaction owned by the current user."""
    txn = Transaction(
        user_id=current_user.id,
        type=body.type,
        amount=body.amount,
        category_id=body.category_id,
        occurred_on=body.occurred_on,
        note=body.note,
    )
    db.add(txn)
    db.commit()
    db.refresh(txn)
    return txn


@router.get("", response_model=TransactionListOut)
def list_transactions(
    from_date: datetime.date | None = Query(default=None, alias="from"),
    to_date: datetime.date | None = Query(default=None, alias="to"),
    category_id: int | None = Query(default=None),
    type: Literal["income", "expense"] | None = Query(default=None),
    limit: int | None = Query(default=None, ge=1),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> TransactionListOut:
    """Return paginated transactions owned by the caller, newest first.

    Query params:
    - from (alias): lower bound date (inclusive)
    - to (alias): upper bound date (inclusive)
    - category_id: filter by category
    - type: income | expense
    - limit: max items to return
    - offset: number of items to skip
    """
    q = db.query(Transaction).filter(Transaction.user_id == current_user.id)

    if from_date is not None:
        q = q.filter(Transaction.occurred_on >= from_date)
    if to_date is not None:
        q = q.filter(Transaction.occurred_on <= to_date)
    if category_id is not None:
        q = q.filter(Transaction.category_id == category_id)
    if type is not None:
        q = q.filter(Transaction.type == type)

    total = q.count()

    q = q.order_by(Transaction.occurred_on.desc(), Transaction.id.desc())
    q = q.offset(offset)
    if limit is not None:
        q = q.limit(limit)

    items = q.all()
    return TransactionListOut(items=items, total=total)


@router.patch("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    transaction_id: int,
    body: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Transaction:
    """Partially update a transaction owned by the caller."""
    txn = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id, Transaction.user_id == current_user.id)
        .first()
    )
    if txn is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(txn, field, value)
    db.commit()
    db.refresh(txn)
    return txn


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a transaction owned by the caller."""
    txn = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id, Transaction.user_id == current_user.id)
        .first()
    )
    if txn is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    db.delete(txn)
    db.commit()
