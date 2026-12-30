"""Tests for the /recurring-expenses router."""

import datetime

import pytest
from fastapi.testclient import TestClient

from app.seed import seed_default_categories


def _register_and_token(client: TestClient, email: str, password: str = "Secret123!") -> str:
    resp = client.post("/auth/register", json={"email": email, "password": password})
    assert resp.status_code in (200, 201), resp.text
    return resp.json()["access_token"]


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(autouse=True)
def seeded_defaults(db_session):
    seed_default_categories(db_session)


def _create(client: TestClient, token: str, **overrides) -> dict:
    body = {"name": "قسط وام", "amount": 5_000_000, "day_of_month": 15}
    body.update(overrides)
    resp = client.post("/recurring-expenses", json=body, headers=_auth(token))
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_create_defaults_type_expense_and_seeds_next_due(client):
    token = _register_and_token(client, "a@example.com")
    data = _create(client, token)
    assert data["type"] == "expense"
    assert data["day_of_month"] == 15
    assert data["active"] is True
    assert data["frequency"] == "monthly"
    # next_due_on is seeded to a valid upcoming date on the 15th (clamped).
    due = datetime.date.fromisoformat(data["next_due_on"])
    assert due >= datetime.date.today()


def test_list_only_returns_own_templates(client):
    token_a = _register_and_token(client, "owner@example.com")
    token_b = _register_and_token(client, "other@example.com")
    _create(client, token_a, name="قسط A")

    resp_b = client.get("/recurring-expenses", headers=_auth(token_b))
    assert resp_b.status_code == 200
    assert resp_b.json() == []

    resp_a = client.get("/recurring-expenses", headers=_auth(token_a))
    assert len(resp_a.json()) == 1


def test_other_user_cannot_access(client):
    token_a = _register_and_token(client, "a2@example.com")
    token_b = _register_and_token(client, "b2@example.com")
    rec = _create(client, token_a)

    assert client.patch(
        f"/recurring-expenses/{rec['id']}", json={"amount": 9}, headers=_auth(token_b)
    ).status_code == 404
    assert client.delete(
        f"/recurring-expenses/{rec['id']}", headers=_auth(token_b)
    ).status_code == 404
    assert client.post(
        f"/recurring-expenses/{rec['id']}/confirm", json={}, headers=_auth(token_b)
    ).status_code == 404


def test_due_includes_past_due_excludes_future(client):
    token = _register_and_token(client, "due@example.com")
    today = datetime.date.today()
    past = _create(client, token, name="گذشته", next_due_on=today.isoformat())
    future = _create(
        client,
        token,
        name="آینده",
        next_due_on=(today + datetime.timedelta(days=5)).isoformat(),
    )

    resp = client.get("/recurring-expenses/due", headers=_auth(token))
    assert resp.status_code == 200
    ids = {item["id"] for item in resp.json()}
    assert past["id"] in ids
    assert future["id"] not in ids
    due_item = next(i for i in resp.json() if i["id"] == past["id"])
    assert due_item["due_on"] == today.isoformat()


def test_confirm_creates_transaction_and_advances_pointer(client):
    token = _register_and_token(client, "confirm@example.com")
    today = datetime.date.today()
    rec = _create(
        client, token, amount=5_000_000, day_of_month=today.day,
        next_due_on=today.isoformat(),
    )

    resp = client.post(
        f"/recurring-expenses/{rec['id']}/confirm", json={}, headers=_auth(token)
    )
    assert resp.status_code == 200, resp.text
    txn = resp.json()
    assert txn["amount"] == 5_000_000
    assert txn["type"] == "expense"
    assert txn["occurred_on"] == today.isoformat()
    assert txn["note"] == rec["name"]
    assert txn["recurring_expense_id"] == rec["id"]

    # Transaction is persisted.
    listed = client.get("/transactions", headers=_auth(token)).json()
    assert any(t["id"] == txn["id"] for t in listed["items"])

    # Pointer advanced → no longer due.
    due_ids = {i["id"] for i in client.get("/recurring-expenses/due", headers=_auth(token)).json()}
    assert rec["id"] not in due_ids


def test_confirm_respects_amount_override(client):
    token = _register_and_token(client, "override@example.com")
    today = datetime.date.today()
    rec = _create(client, token, amount=5_000_000, next_due_on=today.isoformat())

    resp = client.post(
        f"/recurring-expenses/{rec['id']}/confirm",
        json={"amount": 6_250_000, "note": "با جریمه"},
        headers=_auth(token),
    )
    assert resp.status_code == 200
    assert resp.json()["amount"] == 6_250_000
    assert resp.json()["note"] == "با جریمه"


def test_skip_advances_without_transaction(client):
    token = _register_and_token(client, "skip@example.com")
    today = datetime.date.today()
    rec = _create(client, token, next_due_on=today.isoformat())

    before = client.get("/transactions", headers=_auth(token)).json()["total"]
    resp = client.post(f"/recurring-expenses/{rec['id']}/skip", headers=_auth(token))
    assert resp.status_code == 200
    assert datetime.date.fromisoformat(resp.json()["next_due_on"]) > today

    after = client.get("/transactions", headers=_auth(token)).json()["total"]
    assert after == before


def test_update_and_delete(client):
    token = _register_and_token(client, "crud@example.com")
    rec = _create(client, token)

    upd = client.patch(
        f"/recurring-expenses/{rec['id']}",
        json={"amount": 7_000_000, "active": False},
        headers=_auth(token),
    )
    assert upd.status_code == 200
    assert upd.json()["amount"] == 7_000_000
    assert upd.json()["active"] is False

    assert client.delete(
        f"/recurring-expenses/{rec['id']}", headers=_auth(token)
    ).status_code == 204
    assert client.get("/recurring-expenses", headers=_auth(token)).json() == []


def test_requires_auth(client):
    assert client.get("/recurring-expenses").status_code == 401
