"""Tests for the /categories router — TDD for Task 7."""

import pytest
from fastapi.testclient import TestClient

from app.seed import seed_default_categories


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _register_and_token(client: TestClient, email: str, password: str = "Secret123!") -> str:
    resp = client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )
    assert resp.status_code in (200, 201), resp.text
    return resp.json()["access_token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Fixture: ensure default categories are seeded for each test
# ---------------------------------------------------------------------------

@pytest.fixture(autouse=True)
def seeded_defaults(db_session):
    """Seed system default categories into the per-test db session."""
    seed_default_categories(db_session)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

def test_list_returns_seeded_defaults(client):
    """GET /categories returns at least the system default categories."""
    token = _register_and_token(client, "listtest@example.com")
    resp = client.get("/categories", headers=_auth(token))
    assert resp.status_code == 200
    data = resp.json()
    names = [c["name"] for c in data]
    # Must include the uncategorized fallback
    assert "دسته‌بندی‌نشده" in names
    # Must include several defaults
    for expected in ["خرید مواد غذایی", "رستوران و کافه", "حمل‌ونقل"]:
        assert expected in names, f"Expected '{expected}' in category names"
    # All returned categories have the right shape
    for cat in data:
        assert "id" in cat
        assert "name" in cat
        assert "image_key" in cat
        assert "color_key" in cat
        assert "kind" in cat
        assert cat["kind"] in ("income", "expense")


def test_create_custom_category(client):
    """POST /categories creates a user-owned category."""
    token = _register_and_token(client, "creator@example.com")
    resp = client.post(
        "/categories",
        json={
            "name": "دسته سفارشی",
            "image_key": "custom_icon",
            "color_key": "blue",
            "kind": "expense",
        },
        headers=_auth(token),
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["name"] == "دسته سفارشی"
    assert data["image_key"] == "custom_icon"
    assert data["color_key"] == "blue"
    assert data["kind"] == "expense"
    # Must be owned by the user (user_id not null)
    assert data["user_id"] is not None

    # Verify it appears in the listing
    list_resp = client.get("/categories", headers=_auth(token))
    assert list_resp.status_code == 200
    names = [c["name"] for c in list_resp.json()]
    assert "دسته سفارشی" in names


def test_cannot_edit_system_category_403(client):
    """PATCH /categories/{id} on a system category returns 403."""
    token = _register_and_token(client, "patcher@example.com")

    # Find a system category id from the list
    list_resp = client.get("/categories", headers=_auth(token))
    assert list_resp.status_code == 200
    system_cats = [c for c in list_resp.json() if c["user_id"] is None]
    assert len(system_cats) > 0, "Expected system categories to be present"

    system_id = system_cats[0]["id"]
    resp = client.patch(
        f"/categories/{system_id}",
        json={"name": "هک"},
        headers=_auth(token),
    )
    assert resp.status_code == 403, resp.text


def test_delete_own_category_reassigns_transactions_to_uncategorized(client, db_session):
    """DELETE /categories/{id} reassigns the category's transactions to 'دسته‌بندی‌نشده'."""
    from app.models import Transaction, Category
    import datetime

    token = _register_and_token(client, "deleter@example.com")

    # Create a custom category
    create_resp = client.post(
        "/categories",
        json={
            "name": "دسته موقت",
            "image_key": "temp_icon",
            "color_key": "red",
            "kind": "expense",
        },
        headers=_auth(token),
    )
    assert create_resp.status_code == 201, create_resp.text
    cat_id = create_resp.json()["id"]

    # Find the user id from /me
    me_resp = client.get("/me", headers=_auth(token))
    assert me_resp.status_code == 200
    user_id = me_resp.json()["id"]

    # Directly insert a transaction referencing that category
    txn = Transaction(
        user_id=user_id,
        type="expense",
        amount=50000,
        category_id=cat_id,
        occurred_on=datetime.date(2026, 1, 1),
        note="تست",
    )
    db_session.add(txn)
    db_session.commit()
    txn_id = txn.id

    # Delete the category
    del_resp = client.delete(f"/categories/{cat_id}", headers=_auth(token))
    assert del_resp.status_code == 204, del_resp.text

    # The transaction must still exist and point to 'دسته‌بندی‌نشده'
    db_session.expire_all()
    updated_txn = db_session.query(Transaction).filter(Transaction.id == txn_id).first()
    assert updated_txn is not None, "Transaction was deleted — it should have been reassigned"
    assert updated_txn.category_id is not None, "category_id is NULL — expected reassignment to uncategorized"

    uncategorized = (
        db_session.query(Category)
        .filter(Category.name == "دسته‌بندی‌نشده", Category.user_id.is_(None))
        .first()
    )
    assert uncategorized is not None
    assert updated_txn.category_id == uncategorized.id
