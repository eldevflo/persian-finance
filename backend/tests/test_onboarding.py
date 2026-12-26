"""Tests for POST /onboarding — TDD for Task 3."""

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

def test_onboarding_copies_catalog_sets_income_and_flag(client):
    token = _register_and_token(client, "o1@example.com")
    catalog = client.get("/categories/catalog", headers=_auth(token)).json()
    pick = [c["id"] for c in catalog if c["name"] in ("خرید مواد غذایی", "حمل‌ونقل")]
    resp = client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 50000000, "catalog_ids": pick, "custom_categories": [],
    })
    assert resp.status_code in (200, 201)
    body = resp.json()
    assert body["onboarding_completed"] is True
    assert body["monthly_income"] == 50000000
    cats = client.get("/categories", headers=_auth(token)).json()
    names = {c["name"] for c in cats}
    assert {"خرید مواد غذایی", "حمل‌ونقل", "دسته‌بندی‌نشده"} <= names
    assert all(c["user_id"] is not None for c in cats if c["name"] != "دسته‌بندی‌نشده")

def test_onboarding_allows_zero_categories(client):
    token = _register_and_token(client, "o2@example.com")
    resp = client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": None, "catalog_ids": [], "custom_categories": [],
    })
    assert resp.status_code in (200, 201)
    assert resp.json()["onboarding_completed"] is True

def test_onboarding_auto_adds_salary_when_income_set_without_income_category(client):
    token = _register_and_token(client, "o3@example.com")
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 1000, "catalog_ids": [], "custom_categories": [],
    })
    cats = client.get("/categories", headers=_auth(token)).json()
    assert any(c["kind"] == "income" for c in cats)

def test_onboarding_is_noop_when_already_completed(client):
    """Repeat call must leave owned categories and monthly_income unchanged.

    This test is robust to catalog ordering: it captures owned-category ids
    after the FIRST call, then asserts the SECOND call does not alter them.
    """
    token = _register_and_token(client, "o4@example.com")
    catalog = client.get("/categories/catalog", headers=_auth(token)).json()
    # Pick an income catalog entry by kind rather than by position so the
    # test is independent of catalog ordering.
    income_cats = [c for c in catalog if c["kind"] == "income"]
    assert income_cats, "seed data must have at least one income catalog entry"
    first_call_ids = [income_cats[0]["id"]]

    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 1000, "catalog_ids": first_call_ids, "custom_categories": [],
    })
    # Capture state after the first call.
    after_first = client.get("/categories", headers=_auth(token)).json()
    owned_ids_after_first = {c["id"] for c in after_first if c["user_id"] is not None}

    # Second call with different income and an extra category id — should be ignored.
    expense_cats = [c for c in catalog if c["kind"] == "expense"]
    second_call_ids = first_call_ids + ([expense_cats[0]["id"]] if expense_cats else [])
    client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": 9999, "catalog_ids": second_call_ids, "custom_categories": [],
    })

    after_second = client.get("/categories", headers=_auth(token)).json()
    owned_ids_after_second = {c["id"] for c in after_second if c["user_id"] is not None}

    # Idempotency: owned categories must be exactly the same set.
    assert owned_ids_after_second == owned_ids_after_first, (
        "second onboarding call must not add or remove categories"
    )
    # monthly_income must not be overwritten.
    assert client.get("/me", headers=_auth(token)).json()["monthly_income"] == 1000


def test_onboarding_custom_categories_are_created(client):
    """Custom categories passed at onboarding appear in GET /categories as user-owned rows."""
    token = _register_and_token(client, "o5@example.com")
    resp = client.post("/onboarding", headers=_auth(token), json={
        "monthly_income": None,
        "catalog_ids": [],
        "custom_categories": [
            {"name": "سفر", "image_key": "plane", "color_key": "sky", "kind": "expense"},
        ],
    })
    assert resp.status_code in (200, 201)
    assert resp.json()["onboarding_completed"] is True

    cats = client.get("/categories", headers=_auth(token)).json()
    custom = [c for c in cats if c["name"] == "سفر"]
    assert len(custom) == 1, "custom category 'سفر' should appear exactly once"
    assert custom[0]["user_id"] is not None, "custom category must be user-owned"
    assert custom[0]["kind"] == "expense"
