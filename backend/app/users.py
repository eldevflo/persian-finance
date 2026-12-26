"""Users router: profile endpoints (/me) and onboarding."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import get_current_user
from app.models import Category, User
from app.schemas import MeUpdate, OnboardingIn, UserOut

router = APIRouter(tags=["users"])


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)) -> User:
    """Return the authenticated user's profile."""
    return current_user


@router.patch("/me", response_model=UserOut)
def patch_me(
    body: MeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> User:
    """Update the authenticated user's profile fields."""
    if body.display_name is not None:
        current_user.display_name = body.display_name
    if body.currency is not None:
        current_user.currency = body.currency
    if body.theme is not None:
        current_user.theme = body.theme
    db.commit()
    db.refresh(current_user)
    return current_user


_FALLBACK_NAME = "دسته‌بندی‌نشده"
_SALARY_NAME = "حقوق و دستمزد"


@router.post("/onboarding", response_model=UserOut)
def onboard(
    body: OnboardingIn,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> User:
    """First-run onboarding: copy catalog categories, create custom ones, set income.

    Idempotent: if ``onboarding_completed`` is already True, returns the user unchanged.
    """
    if current_user.onboarding_completed:
        return current_user

    created_categories: list[Category] = []

    # 1. Copy chosen catalog categories (system, non-fallback).
    for cat_id in body.catalog_ids:
        source = (
            db.query(Category)
            .filter(
                Category.id == cat_id,
                Category.user_id.is_(None),
                Category.name != _FALLBACK_NAME,
            )
            .first()
        )
        if source is None:
            continue  # silently skip invalid / non-catalog ids
        new_cat = Category(
            user_id=current_user.id,
            name=source.name,
            image_key=source.image_key,
            color_key=source.color_key,
            kind=source.kind,
        )
        db.add(new_cat)
        created_categories.append(new_cat)

    # 2. Create custom categories.
    for custom in body.custom_categories:
        new_cat = Category(
            user_id=current_user.id,
            name=custom.name,
            image_key=custom.image_key,
            color_key=custom.color_key,
            kind=custom.kind,
        )
        db.add(new_cat)
        created_categories.append(new_cat)

    # 3. If income is set and no income category was created, copy the salary default.
    if body.monthly_income and not any(c.kind == "income" for c in created_categories):
        salary = (
            db.query(Category)
            .filter(Category.name == _SALARY_NAME, Category.user_id.is_(None))
            .first()
        )
        if salary is not None:
            db.add(
                Category(
                    user_id=current_user.id,
                    name=salary.name,
                    image_key=salary.image_key,
                    color_key=salary.color_key,
                    kind=salary.kind,
                )
            )

    # 4. Persist income and flag.
    # Normalise: treat 0 and None identically as "no income" so storage,
    # salary auto-add (step 3), and the Home screen are all consistent.
    current_user.monthly_income = body.monthly_income or None
    current_user.onboarding_completed = True
    db.commit()
    db.refresh(current_user)
    return current_user
