
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from models.auth_session import AuthSession


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def create_session(
    db: Session,
    user_id: str,
    token_version: int,
    expires_at: datetime,
) -> AuthSession:
    """Create a persistent authentication session."""

    session = AuthSession(
        session_id=str(uuid4()),
        jti=str(uuid4()),
        user_id=user_id,
        token_version=token_version,
        created_at=utc_now(),
        expires_at=expires_at,
        revoked_at=None,
    )

    db.add(session)
    db.flush()

    return session


def get_valid_session(
    db: Session,
    jti: str,
    user_id: str,
) -> AuthSession | None:
    """Retrieve a session only if it remains valid."""

    session = (
        db.query(AuthSession)
        .filter(
            AuthSession.jti == jti,
            AuthSession.user_id == user_id,
            AuthSession.revoked_at.is_(None),
        )
        .first()
    )

    if session is None:
        return None

    now = utc_now()
    expires_at = session.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if expires_at <= now:
        return None

    return session


def revoke_session(
    db: Session,
    jti: str,
    user_id: str,
) -> bool:
    """Revoke a specific session."""

    session = (
        db.query(AuthSession)
        .filter(
            AuthSession.jti == jti,
            AuthSession.user_id == user_id,
            AuthSession.revoked_at.is_(None),
        )
        .with_for_update()
        .first()
    )

    if session is None:
        return False

    session.revoked_at = utc_now()

    db.flush()

    return True


def revoke_all_user_sessions(
    db: Session,
    user_id: str,
) -> int:
    """Revoke all currently active sessions for a user."""

    now = utc_now()

    sessions = (
        db.query(AuthSession)
        .filter(
            AuthSession.user_id == user_id,
            AuthSession.revoked_at.is_(None),
        )
        .with_for_update()
        .all()
    )

    for session in sessions:
        session.revoked_at = now

    db.flush()

    return len(sessions)
