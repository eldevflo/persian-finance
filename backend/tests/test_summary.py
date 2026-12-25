"""Tests for GET /summary — TDD for Task 9."""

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


def _tx(client, token, type_, amount, occurred_on, category_id=None):
    resp = client.post(
        "/transactions",
        json={
            "type": type_,
            "amount": amount,
            "occurred_on": occurred_on,
            "category_id": category_id,
        },
        headers=_auth(token),
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


# ---------------------------------------------------------------------------
# Fixture: seed default categories for each test
# ---------------------------------------------------------------------------


@pytest.fixture(autouse=True)
def seeded_defaults(db_session):
    seed_default_categories(db_session)


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------


def test_summary_totals_and_net(client):
    """GET /summary returns correct income, expense, and net totals."""
    token = _register_and_token(client, "summary_totals@example.com")

    _tx(client, token, "income", 100_000, "2026-03-01")
    _tx(client, token, "income", 50_000, "2026-03-15")
    _tx(client, token, "expense", 30_000, "2026-03-10")
    _tx(client, token, "expense", 20_000, "2026-03-20")

    r = client.get("/summary?from=2026-03-01&to=2026-03-31", headers=_auth(token))
    assert r.status_code == 200, r.text

    body = r.json()
    assert body["income"] == 150_000
    assert body["expense"] == 50_000
    assert body["net"] == 100_000


def test_summary_by_category_only_expenses_grouped(client):
    """by_category lists only expense transactions, grouped by category."""
    token = _register_and_token(client, "summary_cat@example.com")

    # Create two custom categories
    cat_a = client.post(
        "/categories",
        json={"name": "خوراک", "image_key": "food", "color_key": "green", "kind": "expense"},
        headers=_auth(token),
    ).json()["id"]
    cat_b = client.post(
        "/categories",
        json={"name": "حمل‌ونقل", "image_key": "transport", "color_key": "blue", "kind": "expense"},
        headers=_auth(token),
    ).json()["id"]

    # Expenses in cat_a: 10000 + 5000 = 15000
    _tx(client, token, "expense", 10_000, "2026-03-05", cat_a)
    _tx(client, token, "expense", 5_000, "2026-03-10", cat_a)
    # Expense in cat_b: 7000
    _tx(client, token, "expense", 7_000, "2026-03-12", cat_b)
    # Income should NOT appear in by_category
    _tx(client, token, "income", 99_000, "2026-03-01")
    # Uncategorized expense: 3000 (category_id=null)
    _tx(client, token, "expense", 3_000, "2026-03-20")

    r = client.get("/summary?from=2026-03-01&to=2026-03-31", headers=_auth(token))
    assert r.status_code == 200, r.text
    by_cat = r.json()["by_category"]

    # Must have exactly 3 entries: cat_a, cat_b, and null-category placeholder
    amounts_by_id = {item["category_id"]: item["amount"] for item in by_cat}

    assert amounts_by_id.get(cat_a) == 15_000
    assert amounts_by_id.get(cat_b) == 7_000
    # null category represented with category_id=None
    assert None in amounts_by_id
    assert amounts_by_id[None] == 3_000

    # All items have name, image_key, color_key
    for item in by_cat:
        assert "name" in item
        assert "image_key" in item
        assert "color_key" in item


def test_summary_by_day_buckets(client):
    """by_day returns one entry per active day with correct income/expense totals."""
    token = _register_and_token(client, "summary_day@example.com")

    # Day 2026-03-05: income 1000, expense 400
    _tx(client, token, "income", 1_000, "2026-03-05")
    _tx(client, token, "expense", 400, "2026-03-05")
    # Day 2026-03-10: expense only 200
    _tx(client, token, "expense", 200, "2026-03-10")
    # Day 2026-03-15: income only 500
    _tx(client, token, "income", 500, "2026-03-15")

    r = client.get("/summary?from=2026-03-01&to=2026-03-31", headers=_auth(token))
    assert r.status_code == 200, r.text
    by_day = r.json()["by_day"]

    # Should have exactly 3 day entries
    assert len(by_day) == 3

    days_map = {item["day"]: item for item in by_day}
    assert "2026-03-05" in days_map
    assert "2026-03-10" in days_map
    assert "2026-03-15" in days_map

    assert days_map["2026-03-05"]["income"] == 1_000
    assert days_map["2026-03-05"]["expense"] == 400
    assert days_map["2026-03-10"]["income"] == 0
    assert days_map["2026-03-10"]["expense"] == 200
    assert days_map["2026-03-15"]["income"] == 500
    assert days_map["2026-03-15"]["expense"] == 0


def test_summary_respects_date_range(client):
    """Transactions outside the [from, to] range are excluded from all aggregations."""
    token = _register_and_token(client, "summary_range@example.com")

    # In range
    _tx(client, token, "income", 10_000, "2026-05-15")
    _tx(client, token, "expense", 3_000, "2026-05-15")
    # Outside range (before)
    _tx(client, token, "income", 99_999, "2026-04-30")
    # Outside range (after)
    _tx(client, token, "expense", 99_999, "2026-06-01")

    r = client.get("/summary?from=2026-05-01&to=2026-05-31", headers=_auth(token))
    assert r.status_code == 200, r.text
    body = r.json()

    assert body["income"] == 10_000
    assert body["expense"] == 3_000
    assert body["net"] == 7_000
    # Only one day in by_day
    assert len(body["by_day"]) == 1
    assert body["by_day"][0]["day"] == "2026-05-15"
