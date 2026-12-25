"""TDD tests for /auth endpoints: register, login, refresh."""
import pytest


# ---------------------------------------------------------------------------
# Register
# ---------------------------------------------------------------------------

def test_register_with_email_returns_tokens(client):
    resp = client.post("/auth/register", json={
        "email": "alice@example.com",
        "phone": None,
        "password": "Secret123",
        "display_name": "Alice",
    })
    assert resp.status_code == 201
    body = resp.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert body["token_type"] == "bearer"


def test_register_with_phone_returns_tokens(client):
    resp = client.post("/auth/register", json={
        "email": None,
        "phone": "+989121234567",
        "password": "Secret123",
        "display_name": None,
    })
    assert resp.status_code == 201
    body = resp.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert body["token_type"] == "bearer"


def test_register_requires_email_or_phone(client):
    resp = client.post("/auth/register", json={
        "email": None,
        "phone": None,
        "password": "Secret123",
        "display_name": None,
    })
    assert resp.status_code == 422


def test_register_duplicate_returns_409(client):
    payload = {"email": "bob@example.com", "phone": None, "password": "Secret123", "display_name": "Bob"}
    r1 = client.post("/auth/register", json=payload)
    assert r1.status_code == 201
    r2 = client.post("/auth/register", json=payload)
    assert r2.status_code == 409


# ---------------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------------

def test_login_with_email_and_phone_identifier_succeeds(client):
    # Register user with both email and phone
    client.post("/auth/register", json={
        "email": "carol@example.com",
        "phone": "+989001112233",
        "password": "Pass456",
        "display_name": "Carol",
    })

    # Login by email
    r1 = client.post("/auth/login", json={"identifier": "carol@example.com", "password": "Pass456"})
    assert r1.status_code == 200
    assert "access_token" in r1.json()

    # Login by phone
    r2 = client.post("/auth/login", json={"identifier": "+989001112233", "password": "Pass456"})
    assert r2.status_code == 200
    assert "access_token" in r2.json()


def test_login_wrong_password_401(client):
    client.post("/auth/register", json={
        "email": "dave@example.com",
        "phone": None,
        "password": "CorrectPass",
        "display_name": None,
    })
    resp = client.post("/auth/login", json={"identifier": "dave@example.com", "password": "WrongPass"})
    assert resp.status_code == 401


# ---------------------------------------------------------------------------
# Refresh
# ---------------------------------------------------------------------------

def test_refresh_issues_new_access(client):
    reg = client.post("/auth/register", json={
        "email": "eve@example.com",
        "phone": None,
        "password": "EvePass",
        "display_name": None,
    })
    assert reg.status_code == 201
    refresh_token = reg.json()["refresh_token"]

    resp = client.post("/auth/refresh", json={"refresh_token": refresh_token})
    assert resp.status_code == 200
    body = resp.json()
    assert "access_token" in body
    assert "refresh_token" in body
    assert body["token_type"] == "bearer"
