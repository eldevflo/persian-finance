"""Tests for GET /me and PATCH /me endpoints."""

import pytest


def _register(client, email="user@example.com", password="password123"):
    resp = client.post("/auth/register", json={"email": email, "password": password})
    assert resp.status_code == 201
    return resp.json()["access_token"]


def test_me_requires_auth_401(client):
    """GET /me without a token must return 401."""
    resp = client.get("/me")
    assert resp.status_code == 401


def test_me_returns_profile(client):
    """GET /me with a valid token returns the authenticated user's profile."""
    token = _register(client, email="profile@example.com")
    resp = client.get("/me", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "profile@example.com"
    assert "id" in data
    assert data["currency"] == "IRR"
    assert data["theme"] == "system"


def test_patch_me_updates_currency_and_theme(client):
    """PATCH /me updates currency and theme and returns updated profile."""
    token = _register(client, email="patch@example.com")
    resp = client.patch(
        "/me",
        json={"currency": "USD", "theme": "dark"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["currency"] == "USD"
    assert data["theme"] == "dark"
    assert data["email"] == "patch@example.com"


def test_patch_me_rejects_invalid_currency_422(client):
    """PATCH /me with an invalid currency must return 422."""
    token = _register(client, email="badcurrency@example.com")
    resp = client.patch(
        "/me",
        json={"currency": "INVALID"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422
