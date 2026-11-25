
import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from pwdlib import PasswordHash


# Load environment variables from the project .env file.
load_dotenv()

# JWT configuration.
SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

if not SECRET_KEY or len(SECRET_KEY) < 32:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing or too short. "
        "Configure a secure secret in the .env file."
    )


# Initialize the Argon2 password hashing engine.
password_hasher = PasswordHash.recommended()

# Dummy hash used to perform password verification for
# nonexistent accounts, reducing obvious timing differences.
DUMMY_PASSWORD_HASH = password_hasher.hash(
    "NIORYX-DUMMY-NOT-A-REAL-USER-PASSWORD"
)

def hash_password(password: str) -> str:
    """
    Convert a plain-text password into a secure Argon2 hash.
    """
    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    """
    Compare a submitted password against its stored hash.
    """
    return password_hasher.verify(
        plain_password,
        hashed_password
    )


def create_access_token(
    subject: str,
    expires_delta: timedelta | None = None,
    token_version: int = 0,
    jti: str | None = None,
) -> str:
    """
    Create a signed JWT access token.

    The token includes:
    - sub: user identifier
    - iat: issued-at time
    - exp: expiration time
    - ver: account token version
    - jti: unique persistent session identifier
    """

    if not subject or not subject.strip():
        raise ValueError("Token subject cannot be empty.")

    if (
        isinstance(token_version, bool)
        or not isinstance(token_version, int)
        or token_version < 0
    ):
        raise ValueError(
            "Token version must be a non-negative integer."
        )

    if not jti or not jti.strip():
        raise ValueError(
            "A persistent session identifier (jti) is required."
        )

    now = datetime.now(timezone.utc)

    if expires_delta is None:
        expires_delta = timedelta(
            minutes=ACCESS_TOKEN_EXPIRE_MINUTES
        )

    if expires_delta.total_seconds() <= 0:
        raise ValueError(
            "Token expiration must be in the future."
        )

    expire = now + expires_delta

    payload = {
        "sub": subject,
        "iat": now,
        "exp": expire,
        "ver": token_version,
        "jti": jti,
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

    return token


def decode_access_token(token: str) -> dict:
    """
    Verify JWT signature, required claims, and expiration.
    Invalid or expired tokens raise PyJWT exceptions.
    """

    payload = jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM],
        options={
            "require": ["sub", "iat", "exp", "ver", "jti"]
        },
    )

    return payload
