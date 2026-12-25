import datetime

import pytest

from app.models import Category, Transaction, User


def test_create_user_category_transaction(db_session):
    # Create user with defaults
    user = User(
        email="test@example.com",
        password_hash="hashed",
        display_name="Test User",
    )
    db_session.add(user)
    db_session.flush()  # get user.id without committing

    assert user.id is not None
    assert user.currency == "IRR"
    assert user.theme == "system"

    # Create a system-default category (user_id=None)
    system_cat = Category(
        user_id=None,
        name="Food",
        image_key="food_icon",
        color_key="green",
        kind="expense",
    )
    db_session.add(system_cat)
    db_session.flush()
    assert system_cat.id is not None

    # Create a user-owned category
    user_cat = Category(
        user_id=user.id,
        name="Salary",
        image_key="money_icon",
        color_key="blue",
        kind="income",
    )
    db_session.add(user_cat)
    db_session.flush()

    # Create a transaction
    today = datetime.date.today()
    txn = Transaction(
        user_id=user.id,
        type="expense",
        amount=500000,  # IRR minor unit (integer)
        category_id=system_cat.id,
        occurred_on=today,
        note="Lunch",
    )
    db_session.add(txn)
    db_session.commit()

    # Verify persistence
    db_session.expire_all()

    fetched_user = db_session.get(User, user.id)
    assert fetched_user.email == "test@example.com"
    assert fetched_user.currency == "IRR"
    assert fetched_user.theme == "system"
    assert isinstance(fetched_user.created_at, datetime.datetime)

    fetched_txn = db_session.get(Transaction, txn.id)
    assert fetched_txn.amount == 500000
    assert isinstance(fetched_txn.amount, int)
    assert fetched_txn.occurred_on == today
    assert fetched_txn.note == "Lunch"

    fetched_cat = db_session.get(Category, system_cat.id)
    assert fetched_cat.user_id is None
    assert fetched_cat.name == "Food"
    assert fetched_cat.kind == "expense"


def test_user_phone_only(db_session):
    """User can be created with phone only (no email)."""
    user = User(
        phone="+989121234567",
        password_hash="hashed",
        display_name="Phone User",
    )
    db_session.add(user)
    db_session.commit()

    fetched = db_session.get(User, user.id)
    assert fetched.phone == "+989121234567"
    assert fetched.email is None


def test_transaction_amount_is_int(db_session):
    """Transaction.amount persists and round-trips as int."""
    user = User(email="amt@example.com", password_hash="x")
    db_session.add(user)
    db_session.flush()

    txn = Transaction(
        user_id=user.id,
        type="income",
        amount=1_000_000,
        occurred_on=datetime.date(2026, 1, 15),
    )
    db_session.add(txn)
    db_session.commit()
    db_session.expire_all()

    fetched = db_session.get(Transaction, txn.id)
    assert fetched.amount == 1_000_000
    assert isinstance(fetched.amount, int)
