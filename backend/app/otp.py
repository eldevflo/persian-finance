"""OTP utilities: SmsSender protocol, ConsoleSmsSender, and code generation."""

import hashlib
import random
import string
from typing import Protocol


class SmsSender(Protocol):
    """Protocol for sending SMS messages."""

    def send(self, phone: str, text: str) -> None:
        ...


class ConsoleSmsSender:
    """Default SmsSender that prints messages to stdout."""

    def send(self, phone: str, text: str) -> None:
        print(f"[SMS] To {phone}: {text}")


def get_sms_sender() -> SmsSender:
    """FastAPI dependency that provides the SmsSender implementation."""
    return ConsoleSmsSender()


def generate_otp_code() -> str:
    """Generate a random 6-digit OTP code."""
    return "".join(random.choices(string.digits, k=6))


def hash_otp_code(code: str) -> str:
    """Return a SHA-256 hex digest of the OTP code."""
    return hashlib.sha256(code.encode()).hexdigest()


def verify_otp_code(code: str, code_hash: str) -> bool:
    """Return True if code matches the stored hash."""
    return hashlib.sha256(code.encode()).hexdigest() == code_hash
