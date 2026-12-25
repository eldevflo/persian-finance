"""Seed data for the Persian Finance app.

Call ``seed_default_categories(db)`` on startup (or in tests) to ensure
the system-level categories (``user_id = None``) are present.  The function
is idempotent — running it repeatedly will not create duplicates.
"""

from sqlalchemy.orm import Session

from app.models import Category

# ---------------------------------------------------------------------------
# Default category definitions
# ---------------------------------------------------------------------------

DEFAULT_CATEGORIES: list[dict] = [
    # --- Expense categories ---
    {
        "name": "خرید مواد غذایی",
        "image_key": "cart_groceries",
        "color_key": "green",
        "kind": "expense",
    },
    {
        "name": "رستوران و کافه",
        "image_key": "fork_and_knife",
        "color_key": "orange",
        "kind": "expense",
    },
    {
        "name": "حمل‌ونقل",
        "image_key": "bus_and_metro",
        "color_key": "blue",
        "kind": "expense",
    },
    {
        "name": "مسکن",
        "image_key": "house_key",
        "color_key": "brown",
        "kind": "expense",
    },
    {
        "name": "قبوض",
        "image_key": "lightning_bolt",
        "color_key": "yellow",
        "kind": "expense",
    },
    {
        "name": "خرید و پوشاک",
        "image_key": "shopping_bag",
        "color_key": "pink",
        "kind": "expense",
    },
    {
        "name": "سلامت و درمان",
        "image_key": "stethoscope",
        "color_key": "red",
        "kind": "expense",
    },
    {
        "name": "سرگرمی",
        "image_key": "popcorn_movie",
        "color_key": "purple",
        "kind": "expense",
    },
    # --- Income categories ---
    {
        "name": "حقوق و دستمزد",
        "image_key": "money_briefcase",
        "color_key": "teal",
        "kind": "income",
    },
    {
        "name": "هدیه",
        "image_key": "gift_box",
        "color_key": "coral",
        "kind": "income",
    },
    # --- Uncategorized fallback (must be exactly this name) ---
    {
        "name": "دسته‌بندی‌نشده",
        "image_key": "question_mark",
        "color_key": "gray",
        "kind": "expense",
    },
]


def seed_default_categories(db: Session) -> None:
    """Ensure all system default categories exist in *db*.

    Matches by ``(name, user_id=None)``; inserts any that are missing.
    Safe to call multiple times — will not create duplicates.
    """
    for cat_def in DEFAULT_CATEGORIES:
        exists = (
            db.query(Category)
            .filter(
                Category.name == cat_def["name"],
                Category.user_id.is_(None),
            )
            .first()
        )
        if exists is None:
            db.add(
                Category(
                    user_id=None,
                    name=cat_def["name"],
                    image_key=cat_def["image_key"],
                    color_key=cat_def["color_key"],
                    kind=cat_def["kind"],
                )
            )
    db.commit()
