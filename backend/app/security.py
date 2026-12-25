from datetime import datetime, timezone, timedelta

from jose import jwt, JWTError
from passlib.context import CryptContext

from app.config import settings

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ALGORITHM = "HS256"


def hash_password(raw: str) -> str:
    """Return a bcrypt hash of *raw*."""
    return _pwd_context.hash(raw)


def verify_password(raw: str, hashed: str) -> bool:
    """Return True if *raw* matches *hashed*, False otherwise."""
    return _pwd_context.verify(raw, hashed)


def _make_token(sub: str, token_type: str, expires_delta: timedelta) -> str:
    now = datetime.now(tz=timezone.utc)
    payload = {
        "sub": sub,
        "type": token_type,
        "iat": now,
        "exp": now + expires_delta,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=ALGORITHM)


def create_access_token(sub: str) -> str:
    """Return a signed JWT access token for *sub*."""
    return _make_token(
        sub,
        token_type="access",
        expires_delta=timedelta(minutes=settings.jwt_access_ttl_min),
    )


def create_refresh_token(sub: str) -> str:
    """Return a signed JWT refresh token for *sub*."""
    return _make_token(
        sub,
        token_type="refresh",
        expires_delta=timedelta(days=settings.jwt_refresh_ttl_days),
    )


def decode_token(token: str) -> dict:
    """Decode and validate *token*.  Raises JWTError on invalid or expired tokens."""
    return jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
