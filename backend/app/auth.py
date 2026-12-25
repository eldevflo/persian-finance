"""Auth router: register, login, refresh."""

from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import User
from app.schemas import LoginIn, RegisterIn, TokenPair
from app.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _make_pair(user_id: int) -> TokenPair:
    sub = str(user_id)
    return TokenPair(
        access_token=create_access_token(sub),
        refresh_token=create_refresh_token(sub),
    )


@router.post("/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED)
def register(body: RegisterIn, db: Session = Depends(get_db)) -> TokenPair:
    user = User(
        email=body.email or None,
        phone=body.phone or None,
        password_hash=hash_password(body.password),
        display_name=body.display_name,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with that email or phone already exists.",
        )
    db.refresh(user)
    return _make_pair(user.id)


@router.post("/login", response_model=TokenPair, status_code=status.HTTP_200_OK)
def login(body: LoginIn, db: Session = Depends(get_db)) -> TokenPair:
    user: User | None = (
        db.query(User).filter(
            (User.email == body.identifier) | (User.phone == body.identifier)
        ).first()
    )
    if user is None or not verify_password(body.password, user.password_hash or ""):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )
    return _make_pair(user.id)


class _RefreshIn:
    """Simple holder; using plain BaseModel to avoid import cycle."""


from pydantic import BaseModel as _BaseModel  # noqa: E402 (placed after router for clarity)


class RefreshIn(_BaseModel):
    refresh_token: str


@router.post("/refresh", response_model=TokenPair, status_code=status.HTTP_200_OK)
def refresh(body: RefreshIn) -> TokenPair:
    try:
        payload = decode_token(body.refresh_token)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )
    if payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is not a refresh token.",
        )
    sub: str = payload["sub"]
    return _make_pair(int(sub))
