"""Tests for /transactions router — TDD for Task 8."""

import pytest
from fastapi.testclient import TestClient

from app.seed import seed_default_categories


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _register_and_token(client: TestClient, email: str, password: str = "Secret123!") -> str:
    resp = client.post("/auth/register", json={"email": email, "password": password})
    assert resp.status_code in (200, 201), resp.text
    return resp.json()["access_token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Fixture: seed default categories for each test
# ---------------------------------------------------------------------------


@pytest.fixture(autouse=True)
def seeded_defaults(db_session):
    seed_default_categories(db_session)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------


def test_create_and_get_transaction(client):
    """POST /transactions creates a transaction; GET /{id} returns it."""
    token = _register_and_token(client, "txn_create@example.com")

    payload = {
        "type": "expense",
        "amount": 50000,
        "category_id": None,
        "occurred_on": "2026-01-15",
        "note": "خرید نان",
    }
    create_resp = client.post("/transactions", json=payload, headers=_auth(token))
    assert create_resp.status_code == 201, create_resp.text
    data = create_resp.json()
    assert data["type"] == "expense"
    assert data["amount"] == 50000
    assert data["occurred_on"] == "2026-01-15"
    assert data["note"] == "خرید نان"
    assert data["category_id"] is None
    assert "id" in data
    assert "user_id" in data
    assert "created_at" in data

    # GET /transactions must return the new transaction
    list_resp = client.get("/transactions", headers=_auth(token))
    assert list_resp.status_code == 200, list_resp.text
    body = list_resp.json()
    assert "items" in body
    assert "total" in body
    assert body["total"] == 1
    assert len(body["items"]) == 1
    assert body["items"][0]["id"] == data["id"]


def test_amount_must_be_positive_422(client):
    """POST /transactions with amount=0 or amount=-1 must return 422."""
    token = _register_and_token(client, "txn_amount@example.com")

    for bad_amount in [0, -1]:
        resp = client.post(
            "/transactions",
            json={
                "type": "income",
                "amount": bad_amount,
                "occurred_on": "2026-01-15",
            },
            headers=_auth(token),
        )
        assert resp.status_code == 422, f"Expected 422 for amount={bad_amount}, got {resp.status_code}"


def test_list_filters_by_category_and_date_range(client):
    """GET /transactions respects category_id, from, to, and type filters."""
    token = _register_and_token(client, "txn_filter@example.com")

    # Create a custom category
    cat_resp = client.post(
        "/categories",
        json={"name": "فیلتر", "image_key": "ico", "color_key": "red", "kind": "expense"},
        headers=_auth(token),
    )
    assert cat_resp.status_code == 201, cat_resp.text
    cat_id = cat_resp.json()["id"]

    # Transactions: two in category, one without; different dates and types
    client.post(
        "/transactions",
        json={"type": "expense", "amount": 1000, "category_id": cat_id, "occurred_on": "2026-03-10"},
        headers=_auth(token),
    )
    client.post(
        "/transactions",
        json={"type": "expense", "amount": 2000, "category_id": cat_id, "occurred_on": "2026-03-20"},
        headers=_auth(token),
    )
    client.post(
        "/transactions",
        json={"type": "income", "amount": 9999, "occurred_on": "2026-03-15"},
        headers=_auth(token),
    )

    # Filter by category — should return 2
    r = client.get(f"/transactions?category_id={cat_id}", headers=_auth(token))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["total"] == 2
    assert all(t["category_id"] == cat_id for t in body["items"])

    # Filter by type=income — should return 1
    r = client.get("/transactions?type=income", headers=_auth(token))
    assert r.status_code == 200, r.text
    assert r.json()["total"] == 1

    # Filter by date range: from=2026-03-11 to=2026-03-19 → only the 2026-03-15 income
    r = client.get("/transactions?from=2026-03-11&to=2026-03-19", headers=_auth(token))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["total"] == 1
    assert body["items"][0]["occurred_on"] == "2026-03-15"

    # Ordering: newest first — no filter, should come back 2026-03-20, 2026-03-15, 2026-03-10
    r = client.get("/transactions", headers=_auth(token))
    dates = [t["occurred_on"] for t in r.json()["items"]]
    assert dates == sorted(dates, reverse=True)


def test_list_pagination(client):
    """GET /transactions limit/offset pagination returns correct slices."""
    token = _register_and_token(client, "txn_page@example.com")

    for i in range(5):
        client.post(
            "/transactions",
            json={"type": "expense", "amount": (i + 1) * 100, "occurred_on": f"2026-01-{i + 1:02d}"},
            headers=_auth(token),
        )

    # Total is 5; first page (limit=2, offset=0) has 2 items
    r = client.get("/transactions?limit=2&offset=0", headers=_auth(token))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["total"] == 5
    assert len(body["items"]) == 2

    # Second page (limit=2, offset=2) has 2 items
    r = client.get("/transactions?limit=2&offset=2", headers=_auth(token))
    body2 = r.json()
    assert body2["total"] == 5
    assert len(body2["items"]) == 2

    # Pages must not overlap
    ids_page1 = {t["id"] for t in body["items"]}
    ids_page2 = {t["id"] for t in body2["items"]}
    assert ids_page1.isdisjoint(ids_page2)


def test_cannot_access_other_users_transaction_404(client):
    """PATCH and DELETE on another user's transaction must return 404."""
    token_a = _register_and_token(client, "txn_owner@example.com")
    token_b = _register_and_token(client, "txn_thief@example.com")

    # User A creates a transaction
    create_resp = client.post(
        "/transactions",
        json={"type": "income", "amount": 300000, "occurred_on": "2026-06-01"},
        headers=_auth(token_a),
    )
    assert create_resp.status_code == 201, create_resp.text
    txn_id = create_resp.json()["id"]

    # User B tries to PATCH it → 404
    patch_resp = client.patch(
        f"/transactions/{txn_id}",
        json={"amount": 1},
        headers=_auth(token_b),
    )
    assert patch_resp.status_code == 404, patch_resp.text

    # User B tries to DELETE it → 404
    delete_resp = client.delete(f"/transactions/{txn_id}", headers=_auth(token_b))
    assert delete_resp.status_code == 404, delete_resp.text
