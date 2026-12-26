"""FastAPI router for /categories — CRUD with system defaults and ownership checks."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User
from app.schemas import CategoryCreate, CategoryOut, CategoryUpdate
from app.seed import seed_default_categories

router = APIRouter(prefix="/categories", tags=["categories"])

# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _get_uncategorized(db: Session) -> Category:
    """Return the system-level 'دسته‌بندی‌نشده' category, seeding if needed."""
    fallback = (
        db.query(Category)
        .filter(Category.name == "دسته‌بندی‌نشده", Category.user_id.is_(None))
        .first()
    )
    if fallback is None:
        # Edge case: seed was not run yet — do it now.
        seed_default_categories(db)
        fallback = (
            db.query(Category)
            .filter(Category.name == "دسته‌بندی‌نشده", Category.user_id.is_(None))
            .first()
        )
    return fallback  # type: ignore[return-value]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@router.get("/catalog", response_model=list[CategoryOut])
def list_catalog(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Category]:
    """Return system default categories excluding the fallback 'دسته‌بندی‌نشده'.

    Income categories are listed before expense categories so that
    catalog[0] is predictably an income entry (useful for onboarding).
    """
    return (
        db.query(Category)
        .filter(Category.user_id.is_(None), Category.name != "دسته‌بندی‌نشده")
        .order_by(Category.kind.desc(), Category.id.asc())
        .all()
    )


@router.get("", response_model=list[CategoryOut])
def list_categories(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Category]:
    """Return the caller's own categories plus the system fallback only."""
    fallback = _get_uncategorized(db)
    own = db.query(Category).filter(Category.user_id == current_user.id).all()
    return own + [fallback]


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    body: CategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Category:
    """Create a new category owned by the current user."""
    cat = Category(
        user_id=current_user.id,
        name=body.name,
        image_key=body.image_key,
        color_key=body.color_key,
        kind=body.kind,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.patch("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    body: CategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Category:
    """Update a user-owned category.  Returns 403 for system categories."""
    cat = db.query(Category).filter(Category.id == category_id).first()
    if cat is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if cat.user_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="System categories cannot be edited.",
        )
    if cat.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this category.",
        )

    update_data = body.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(cat, field, value)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a user-owned category.

    Before deleting, all transactions that reference this category are
    reassigned to the system-level 'دسته‌بندی‌نشده' fallback category so that
    no transaction history is lost.
    """
    cat = db.query(Category).filter(Category.id == category_id).first()
    if cat is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    if cat.user_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="System categories cannot be deleted.",
        )
    if cat.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this category.",
        )

    # Reassign all transactions referencing this category to 'دسته‌بندی‌نشده'
    fallback = _get_uncategorized(db)
    (
        db.query(Transaction)
        .filter(Transaction.category_id == category_id)
        .update({"category_id": fallback.id}, synchronize_session="fetch")
    )

    db.delete(cat)
    db.commit()
