"""Auth router: register, login, refresh, OTP."""

import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from jose import JWTError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models import OtpCode, User
from app.otp import SmsSender, generate_otp_code, get_sms_sender, hash_otp_code, verify_otp_code
from app.schemas import LoginIn, OtpRequestIn, OtpVerifyIn, RefreshIn, RegisterIn, TokenPair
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


@router.post("/otp/request", status_code=status.HTTP_200_OK)
def otp_request(
    body: OtpRequestIn,
    db: Session = Depends(get_db),
    sms: SmsSender = Depends(get_sms_sender),
) -> dict:
    """Ensure a user exists for the given phone, generate an OTP, and send it."""
    # Ensure user exists (create if new)
    user = db.query(User).filter(User.phone == body.phone).first()
    if user is None:
        user = User(phone=body.phone)
        db.add(user)
        db.commit()
        db.refresh(user)

    # Generate code and store its hash
    code = generate_otp_code()
    code_hash = hash_otp_code(code)
    expires_at = datetime.datetime.now(datetime.UTC) + datetime.timedelta(minutes=settings.otp_ttl_min)

    otp = OtpCode(phone=body.phone, code_hash=code_hash, expires_at=expires_at, consumed=False)
    db.add(otp)
    db.commit()

    # Send via injected sender
    sms.send(body.phone, f"Your verification code is: {code}")

    return {"detail": "OTP sent."}


@router.post("/otp/verify", response_model=TokenPair, status_code=status.HTTP_200_OK)
def otp_verify(
    body: OtpVerifyIn,
    db: Session = Depends(get_db),
) -> TokenPair:
    """Verify an OTP code and issue tokens."""
    now = datetime.datetime.now(datetime.UTC)

    # Find the most recent non-consumed, non-expired code for this phone
    row: OtpCode | None = (
        db.query(OtpCode)
        .filter(
            OtpCode.phone == body.phone,
            OtpCode.consumed == False,  # noqa: E712
            OtpCode.expires_at > now,
        )
        .order_by(OtpCode.id.desc())
        .first()
    )

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid OTP found for this phone. It may have expired.",
        )

    if not verify_otp_code(body.code, row.code_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid OTP code.",
        )

    # Mark consumed
    row.consumed = True
    db.commit()

    # Find or create user
    user = db.query(User).filter(User.phone == body.phone).first()
    if user is None:
        user = User(phone=body.phone)
        db.add(user)
        db.commit()
        db.refresh(user)

    return _make_pair(user.id)
