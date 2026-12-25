import pytest
from jose import JWTError

from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)


def test_hash_roundtrip():
    raw = "super-secret-password"
    hashed = hash_password(raw)
    assert verify_password(raw, hashed) is True
    assert verify_password("wrong-password", hashed) is False


def test_token_roundtrip():
    sub = "user-123"
    access_token = create_access_token(sub)
    refresh_token = create_refresh_token(sub)

    access_payload = decode_token(access_token)
    refresh_payload = decode_token(refresh_token)

    assert access_payload["sub"] == sub
    assert refresh_payload["sub"] == sub

    assert access_payload["type"] == "access"
    assert refresh_payload["type"] == "refresh"

    # access and refresh tokens must be different
    assert access_token != refresh_token


def test_expired_token_rejected():
    """A token created with a negative TTL must raise on decode."""
    from datetime import datetime, timezone, timedelta
    from jose import jwt
    from app.config import settings

    expired_payload = {
        "sub": "user-expired",
        "type": "access",
        "exp": datetime.now(tz=timezone.utc) - timedelta(minutes=5),
    }
    expired_token = jwt.encode(
        expired_payload, settings.jwt_secret, algorithm="HS256"
    )

    with pytest.raises(Exception):
        decode_token(expired_token)
