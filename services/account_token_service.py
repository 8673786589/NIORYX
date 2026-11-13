
import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from models.account_action_token import AccountActionToken


EMAIL_VERIFICATION = "email_verification"
PASSWORD_RESET = "password_reset"

TOKEN_LENGTH_BYTES = 32

TOKEN_EXPIRY_MINUTES = {
    EMAIL_VERIFICATION: 30,
    PASSWORD_RESET: 15,
}


class AccountTokenError(Exception):
    """Raised when an account-action token operation fails."""


def hash_action_token(raw_token: str) -> str:
    """Return a SHA-256 hash of a raw account-action token."""

    if not raw_token:
        raise ValueError("Token cannot be empty.")

    return hashlib.sha256(
        raw_token.encode("utf-8")
    ).hexdigest()


def create_action_token(
    db: Session,
    user_id: str,
    purpose: str,
) -> tuple[str, AccountActionToken]:
    """
    Create a secure, expiring account-action token.

    Only the token hash is stored in the database.
    The raw token is returned once for email delivery.
    """

    if purpose not in TOKEN_EXPIRY_MINUTES:
        raise ValueError("Unsupported account-action token purpose.")

    if not user_id or not user_id.strip():
        raise ValueError("User ID cannot be empty.")

    raw_token = secrets.token_urlsafe(TOKEN_LENGTH_BYTES)

    token_hash = hash_action_token(raw_token)

    now = datetime.now(timezone.utc)

    expires_at = now + timedelta(
        minutes=TOKEN_EXPIRY_MINUTES[purpose]
    )

    # Invalidate earlier unused tokens for the same user and purpose.
    db.query(AccountActionToken).filter(
        AccountActionToken.user_id == user_id,
        AccountActionToken.purpose == purpose,
        AccountActionToken.used_at.is_(None),
    ).update(
        {"used_at": now},
        synchronize_session=False,
    )

    token_record = AccountActionToken(
        user_id=user_id,
        token_hash=token_hash,
        purpose=purpose,
        expires_at=expires_at,
    )

    db.add(token_record)

    return raw_token, token_record


def validate_action_token(
    db: Session,
    raw_token: str,
    purpose: str,
) -> AccountActionToken | None:
    """
    Find and validate an unused, unexpired account-action token.

    Returns None if the token is invalid, expired, used,
    or intended for a different purpose.
    """

    if not raw_token:
        return None

    if purpose not in TOKEN_EXPIRY_MINUTES:
        raise ValueError("Unsupported account-action token purpose.")

    token_hash = hash_action_token(raw_token)

    token_record = (
        db.query(AccountActionToken)
        .filter(
            AccountActionToken.token_hash == token_hash,
            AccountActionToken.purpose == purpose,
            AccountActionToken.used_at.is_(None),
            AccountActionToken.expires_at > datetime.now(timezone.utc),
        )
        .with_for_update()
        .first()
    )

    return token_record


def consume_action_token(
    token_record: AccountActionToken,
) -> None:
    """Mark an account-action token as used."""

    if token_record.used_at is not None:
        raise AccountTokenError("Token has already been used.")

    token_record.used_at = datetime.now(timezone.utc)
