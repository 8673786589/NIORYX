import hashlib
import hmac
import os
import secrets

from datetime import datetime, timedelta, timezone
from typing import Iterable

from sqlalchemy import case, delete
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from models.login_attempt import LoginAttempt


WINDOW_SECONDS = 15 * 60
BLOCK_SECONDS = 15 * 60

MAX_ACCOUNT_ATTEMPTS = 5
MAX_SOURCE_ATTEMPTS = 20


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _rate_limit_secret() -> bytes:
    """
    Use a dedicated rate-limit secret where configured.

    Fall back to the JWT secret so a separate secret is not
    mandatory during local development.
    """

    secret = (
        os.getenv("NIORYX_RATE_LIMIT_SECRET")
        or os.getenv("JWT_SECRET_KEY")
    )

    if not secret:
        raise RuntimeError(
            "NIORYX rate-limit hashing secret is not configured."
        )

    return secret.encode("utf-8")


def _hash_key(value: str) -> str:
    return hmac.new(
        _rate_limit_secret(),
        value.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def account_key(normalized_email: str) -> str:
    return _hash_key(f"account:{normalized_email}")


def source_key(source_identifier: str) -> str:
    return _hash_key(f"source:{source_identifier}")


def _get_record(
    db: Session,
    key_hash: str,
) -> LoginAttempt | None:
    return (
        db.query(LoginAttempt)
        .filter(LoginAttempt.key_hash == key_hash)
        .first()
    )


def _is_blocked(
    record: LoginAttempt | None,
    now: datetime,
) -> bool:
    if record is None or record.blocked_until is None:
        return False

    blocked_until = record.blocked_until

    if blocked_until.tzinfo is None:
        blocked_until = blocked_until.replace(
            tzinfo=timezone.utc
        )

    return blocked_until > now


def is_login_blocked(
    db: Session,
    keys: Iterable[str],
) -> bool:
    now = utc_now()

    for key_hash in keys:
        record = _get_record(db, key_hash)

        if _is_blocked(record, now):
            return True

    return False


def _record_failure_atomic(
    db: Session,
    key_hash: str,
    max_attempts: int,
    now: datetime,
) -> None:
    """
    Atomically create or update a login-attempt counter
    using SQLite's UPSERT mechanism.

    This avoids the read-then-write race that can occur
    when concurrent requests update the same key.
    """

    cutoff = now - timedelta(seconds=WINDOW_SECONDS)

    insert_factory = (
        pg_insert
        if db.get_bind().dialect.name == "postgresql"
        else sqlite_insert
    )

    insert_statement = insert_factory(LoginAttempt).values(
        attempt_id=secrets.token_hex(16),
        key_hash=key_hash,
        window_started_at=now,
        attempts=1,
        blocked_until=(
            now + timedelta(seconds=BLOCK_SECONDS)
            if max_attempts <= 1
            else None
        ),
        updated_at=now,
    )

    existing_window_expired = (
        LoginAttempt.window_started_at <= cutoff
    )

    updated_attempts = case(
        (
            existing_window_expired,
            1,
        ),
        else_=LoginAttempt.attempts + 1,
    )

    updated_window_start = case(
        (
            existing_window_expired,
            now,
        ),
        else_=LoginAttempt.window_started_at,
    )

    updated_blocked_until = case(
        (
            updated_attempts >= max_attempts,
            now + timedelta(seconds=BLOCK_SECONDS),
        ),
        (
            existing_window_expired,
            None,
        ),
        else_=LoginAttempt.blocked_until,
    )

    upsert_statement = insert_statement.on_conflict_do_update(
        index_elements=[LoginAttempt.key_hash],
        set_={
            "window_started_at": updated_window_start,
            "attempts": updated_attempts,
            "blocked_until": updated_blocked_until,
            "updated_at": now,
        },
    )

    db.execute(upsert_statement)


def record_login_failure(
    db: Session,
    keys: Iterable[tuple[str, int]],
) -> None:
    """
    Record failed authentication against multiple independent keys.

    Each tuple contains (key_hash, maximum_attempts).
    Updates are performed atomically by SQLite.
    """

    now = utc_now()

    try:
        for key_hash, max_attempts in keys:
            _record_failure_atomic(
                db=db,
                key_hash=key_hash,
                max_attempts=max_attempts,
                now=now,
            )

        db.commit()

    except Exception:
        db.rollback()
        raise


def reset_login_attempts(
    db: Session,
    keys: Iterable[str],
) -> None:
    """
    Atomically delete login-attempt records for the supplied keys.
    """

    key_hashes = list(keys)

    if not key_hashes:
        return

    try:
        db.execute(
            delete(LoginAttempt).where(
                LoginAttempt.key_hash.in_(key_hashes)
            )
        )

        db.commit()

    except Exception:
        db.rollback()
        raise

def build_login_keys(
    normalized_email: str,
    source_identifier: str,
) -> tuple[list[str], list[tuple[str, int]]]:
    """
    Build separate hashed account and source keys.

    Returns:
        check_keys:
            Keys used to check existing blocks.

        failure_keys:
            Keys and their individual limits for failed attempts.
    """

    account_hash = account_key(normalized_email)
    source_hash = source_key(source_identifier)

    return (
        [account_hash, source_hash],
        [
            (account_hash, MAX_ACCOUNT_ATTEMPTS),
            (source_hash, MAX_SOURCE_ATTEMPTS),
        ],
    )