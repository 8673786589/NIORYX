
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base
from models.account_action_token import AccountActionToken
from models.user import User
from services.account_token_service import (
    EMAIL_VERIFICATION,
    PASSWORD_RESET,
    TOKEN_EXPIRY_MINUTES,
    AccountTokenError,
    consume_action_token,
    create_action_token,
    hash_action_token,
    validate_action_token,
)


@pytest.fixture
def db_session():
    """Provide an isolated SQLite database with foreign keys enabled."""

    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(test_engine, "connect")
    def enable_foreign_keys(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()

    test_user = User(
        email="token-tests@example.com",
        password_hash="test-password-hash",
    )
    db.add(test_user)
    db.commit()
    db.refresh(test_user)

    try:
        yield db
    finally:
        db.close()
        base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


def get_test_user_id(db_session):
    """Return the real test user's database ID."""

    test_user = (
        db_session.query(User)
        .filter_by(email="token-tests@example.com")
        .one()
    )
    return test_user.user_id


def test_hash_action_token_returns_sha256_hash():
    raw_token = "example-secure-token"

    token_hash = hash_action_token(raw_token)

    assert len(token_hash) == 64
    assert token_hash != raw_token
    assert token_hash == hash_action_token(raw_token)


def test_hash_action_token_rejects_empty_token():
    with pytest.raises(ValueError):
        hash_action_token("")


@pytest.mark.parametrize(
    ("purpose", "expected_minutes"),
    [
        (EMAIL_VERIFICATION, 30),
        (PASSWORD_RESET, 15),
    ],
)
def test_token_expiration_configuration(purpose, expected_minutes):
    assert TOKEN_EXPIRY_MINUTES[purpose] == expected_minutes


def test_create_action_token_rejects_unsupported_purpose(db_session):
    with pytest.raises(ValueError):
        create_action_token(
            db=db_session,
            user_id=get_test_user_id(db_session),
            purpose="unsupported",
        )


def test_create_action_token_rejects_empty_user_id(db_session):
    with pytest.raises(ValueError):
        create_action_token(
            db=db_session,
            user_id=" ",
            purpose=EMAIL_VERIFICATION,
        )


def test_create_action_token_stores_only_hash(db_session):
    user_id = get_test_user_id(db_session)

    raw_token, token_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=EMAIL_VERIFICATION,
    )

    db_session.commit()

    assert raw_token
    assert token_record.user_id == user_id
    assert token_record.purpose == EMAIL_VERIFICATION
    assert token_record.token_hash == hash_action_token(raw_token)
    assert token_record.token_hash != raw_token
    assert token_record.used_at is None

    # SQLite may return timezone-naive datetimes.
    expires_at = token_record.expires_at.replace(tzinfo=timezone.utc)

    assert expires_at > datetime.now(timezone.utc)

    stored_record = (
        db_session.query(AccountActionToken)
        .filter_by(token_id=token_record.token_id)
        .first()
    )

    assert stored_record is not None
    assert stored_record.token_hash == hash_action_token(raw_token)


def test_create_action_token_invalidates_previous_unused_tokens(db_session):
    user_id = get_test_user_id(db_session)

    old_raw_token, old_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=PASSWORD_RESET,
    )

    db_session.commit()

    new_raw_token, new_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=PASSWORD_RESET,
    )

    db_session.commit()

    db_session.refresh(old_record)

    assert old_record.used_at is not None

    assert validate_action_token(
        db_session,
        old_raw_token,
        PASSWORD_RESET,
    ) is None

    assert validate_action_token(
        db_session,
        new_raw_token,
        PASSWORD_RESET,
    ) is not None


def test_validate_action_token_returns_none_for_empty_token(db_session):
    result = validate_action_token(
        db=db_session,
        raw_token="",
        purpose=PASSWORD_RESET,
    )

    assert result is None


def test_validate_action_token_rejects_unsupported_purpose(db_session):
    with pytest.raises(ValueError):
        validate_action_token(
            db=db_session,
            raw_token="example-token",
            purpose="unsupported",
        )


def test_validate_action_token_rejects_wrong_purpose(db_session):
    user_id = get_test_user_id(db_session)

    raw_token, _ = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=EMAIL_VERIFICATION,
    )

    db_session.commit()

    result = validate_action_token(
        db_session,
        raw_token,
        PASSWORD_RESET,
    )

    assert result is None


def test_validate_action_token_rejects_expired_token(db_session):
    user_id = get_test_user_id(db_session)

    raw_token, token_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=EMAIL_VERIFICATION,
    )

    db_session.commit()

    token_record.expires_at = (
        datetime.now(timezone.utc) - timedelta(minutes=1)
    )

    db_session.commit()

    result = validate_action_token(
        db_session,
        raw_token,
        EMAIL_VERIFICATION,
    )

    assert result is None


def test_consume_action_token_marks_token_used(db_session):
    user_id = get_test_user_id(db_session)

    raw_token, token_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=PASSWORD_RESET,
    )

    db_session.commit()

    consume_action_token(token_record)
    db_session.commit()

    assert token_record.used_at is not None

    assert validate_action_token(
        db_session,
        raw_token,
        PASSWORD_RESET,
    ) is None


def test_consume_action_token_rejects_already_used_token(db_session):
    user_id = get_test_user_id(db_session)

    _, token_record = create_action_token(
        db=db_session,
        user_id=user_id,
        purpose=PASSWORD_RESET,
    )

    db_session.commit()

    consume_action_token(token_record)
    db_session.commit()

    with pytest.raises(AccountTokenError):
        consume_action_token(token_record)


def test_database_rejects_token_for_nonexistent_user(db_session):
    token_record = AccountActionToken(
        user_id="nonexistent-user-id",
        token_hash=hash_action_token("orphan-token"),
        purpose=PASSWORD_RESET,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
    )

    db_session.add(token_record)

    with pytest.raises(IntegrityError):
        db_session.commit()

    db_session.rollback()


def test_deleting_user_cascades_to_account_tokens(db_session):
    user = (
        db_session.query(User)
        .filter_by(email="token-tests@example.com")
        .one()
    )

    _, token_record = create_action_token(
        db=db_session,
        user_id=user.user_id,
        purpose=PASSWORD_RESET,
    )

    db_session.commit()

    token_id = token_record.token_id

    db_session.delete(user)
    db_session.commit()

    remaining_token = (
        db_session.query(AccountActionToken)
        .filter_by(token_id=token_id)
        .first()
    )

    assert remaining_token is None
