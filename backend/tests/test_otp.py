"""Tests for OTP request and verify endpoints (TDD)."""

import datetime

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.db import get_db
from app.otp import get_sms_sender, SmsSender


class FakeSmsSender:
    """Recording fake that captures sent messages."""

    def __init__(self):
        self.sent: list[dict] = []

    def send(self, phone: str, text: str) -> None:
        self.sent.append({"phone": phone, "text": text})


@pytest.fixture()
def fake_sender():
    return FakeSmsSender()


@pytest.fixture()
def client_with_fake_sender(db_session, fake_sender):
    """Client with both DB and SMS sender overridden."""
    from app.db import get_db

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    def override_get_sender():
        return fake_sender

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_sms_sender] = override_get_sender
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


PHONE = "+989123456789"


def test_request_sends_code_and_stores_hash(client_with_fake_sender, fake_sender, db_session):
    """OTP request: exactly one SMS is sent; a hashed code row exists in DB."""
    from app.models import OtpCode

    resp = client_with_fake_sender.post("/auth/otp/request", json={"phone": PHONE})
    assert resp.status_code == 200

    # Exactly one message sent
    assert len(fake_sender.sent) == 1
    assert fake_sender.sent[0]["phone"] == PHONE

    # A hashed OTP row exists for that phone
    row = db_session.query(OtpCode).filter(OtpCode.phone == PHONE).first()
    assert row is not None
    assert row.code_hash != ""
    assert not row.consumed
    # The hash must NOT equal a raw digit string (i.e. it's actually hashed)
    sent_text = fake_sender.sent[0]["text"]
    # Extract the numeric code from the text (the code appears in the SMS text)
    import re
    match = re.search(r"\d{6}", sent_text)
    assert match, "No 6-digit code found in SMS text"
    code = match.group()
    assert row.code_hash != code  # hash ≠ plaintext


def test_verify_correct_code_returns_tokens(client_with_fake_sender, fake_sender):
    """OTP verify with correct code returns a token pair."""
    import re

    client_with_fake_sender.post("/auth/otp/request", json={"phone": PHONE})
    code = re.search(r"\d{6}", fake_sender.sent[0]["text"]).group()

    resp = client_with_fake_sender.post(
        "/auth/otp/verify", json={"phone": PHONE, "code": code}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


def test_verify_wrong_code_401(client_with_fake_sender):
    """OTP verify with wrong code returns 401."""
    client_with_fake_sender.post("/auth/otp/request", json={"phone": PHONE})

    resp = client_with_fake_sender.post(
        "/auth/otp/verify", json={"phone": PHONE, "code": "000000"}
    )
    assert resp.status_code == 401


def test_verify_expired_code_400(client_with_fake_sender, fake_sender, db_session):
    """OTP verify with expired code returns 400."""
    import re
    from app.models import OtpCode

    client_with_fake_sender.post("/auth/otp/request", json={"phone": PHONE})
    code = re.search(r"\d{6}", fake_sender.sent[0]["text"]).group()

    # Expire the row in DB
    row = db_session.query(OtpCode).filter(OtpCode.phone == PHONE).first()
    row.expires_at = datetime.datetime.now(datetime.UTC) - datetime.timedelta(minutes=10)
    db_session.flush()

    resp = client_with_fake_sender.post(
        "/auth/otp/verify", json={"phone": PHONE, "code": code}
    )
    assert resp.status_code == 400


def test_code_single_use(client_with_fake_sender, fake_sender):
    """A verified OTP code cannot be used a second time."""
    import re

    client_with_fake_sender.post("/auth/otp/request", json={"phone": PHONE})
    code = re.search(r"\d{6}", fake_sender.sent[0]["text"]).group()

    # First verify succeeds
    resp1 = client_with_fake_sender.post(
        "/auth/otp/verify", json={"phone": PHONE, "code": code}
    )
    assert resp1.status_code == 200

    # Second verify of same code fails
    resp2 = client_with_fake_sender.post(
        "/auth/otp/verify", json={"phone": PHONE, "code": code}
    )
    assert resp2.status_code in (400, 401)
