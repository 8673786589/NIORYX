
import re
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock

import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base, get_db
from main import app
from models.user import User
from models.account_action_token import AccountActionToken
from services.account_token_service import (
    PASSWORD_RESET,
    hash_action_token,
)
from services.email_service import EmailServiceError


EMAIL = "analyst@example.com"
CURRENT_PASSWORD = "StrongPassword123!"
NEW_PASSWORD = "NewStrongPassword456!"


@pytest.fixture
def test_context(monkeypatch):
    """Create an isolated database and capture outgoing test emails."""

    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    base.metadata.create_all(bind=test_engine)

    email_outbox = []

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    def fake_send_email(to_email, subject, html):
        email_outbox.append({
            "to": to_email,
            "subject": subject,
            "html": html,
        })
        return "mock-email-id"

    monkeypatch.setattr(
        "auth.routes.send_email",
        fake_send_email,
    )

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield {
            "client": test_client,
            "session_factory": TestingSessionLocal,
            "email_outbox": email_outbox,
        }

    app.dependency_overrides.clear()
    base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def register_and_verify_user(context):
    """Register and verify a test account."""

    registration = context["client"].post(
        "/auth/register",
        json={
            "email": EMAIL,
            "password": CURRENT_PASSWORD,
        },
    )

    assert registration.status_code == 201

    context["email_outbox"].clear()

    db = context["session_factory"]()

    try:
        user = (
            db.query(User)
            .filter_by(email=EMAIL)
            .one()
        )

        user.email_verified = True
        user.email_verified_at = datetime.now(timezone.utc)

        db.commit()

    finally:
        db.close()


def request_password_reset(context):
    """Request a password-reset email."""

    return context["client"].post(
        "/auth/forgot-password",
        json={"email": EMAIL},
    )


def get_user(session_factory):
    """Return the test user."""

    db = session_factory()

    try:
        return (
            db.query(User)
            .filter_by(email=EMAIL)
            .one()
        )

    finally:
        db.close()


def get_reset_token(session_factory):
    """Return the latest password-reset token record."""

    db = session_factory()

    try:
        return (
            db.query(AccountActionToken)
            .filter(
                AccountActionToken.user_id
                == (
                    db.query(User.user_id)
                    .filter(User.email == EMAIL)
                    .scalar()
                ),
                AccountActionToken.purpose == PASSWORD_RESET,
            )
            .order_by(AccountActionToken.created_at.desc())
            .first()
        )

    finally:
        db.close()


def extract_reset_token(email_html):
    """Extract the raw reset token from the email URL."""

    token_match = re.search(
        r'href="[^"]*#token=([^"]+)"',
        email_html,
    )

    assert token_match is not None

    return token_match.group(1)


def create_reset_token(context):
    """Request a reset link and return its raw token."""

    response = request_password_reset(context)

    assert response.status_code == 200
    assert len(context["email_outbox"]) == 1

    return extract_reset_token(
        context["email_outbox"][0]["html"]
    )


def confirm_password_reset(client, token, new_password=NEW_PASSWORD):
    """Call the password-reset confirmation endpoint."""

    return client.post(
        "/auth/reset-password/confirm",
        json={
            "token": token,
            "new_password": new_password,
        },
    )


def test_valid_reset_changes_password_and_consumes_token(test_context):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    token_record = get_reset_token(
        context["session_factory"],
    )

    assert token_record is not None
    assert token_record.token_hash == hash_action_token(raw_token)
    assert token_record.used_at is None

    context["email_outbox"].clear()

    response = confirm_password_reset(
        context["client"],
        raw_token,
    )

    assert response.status_code == 200
    assert response.json() == {
        "message": (
            "Your NIORYX password has been reset successfully. "
            "Please log in using your new password."
        ),
    }

    updated_user = get_user(context["session_factory"])

    from auth.security import verify_password

    assert verify_password(
        NEW_PASSWORD,
        updated_user.password_hash,
    )

    assert not verify_password(
        CURRENT_PASSWORD,
        updated_user.password_hash,
    )

    assert updated_user.token_version == 1

    updated_token = get_reset_token(
        context["session_factory"],
    )

    assert updated_token.used_at is not None

    assert len(context["email_outbox"]) == 1

    notification = context["email_outbox"][0]

    assert notification["to"] == EMAIL
    assert notification["subject"] == "Your NIORYX password was changed"


def test_invalid_reset_token_is_rejected_without_password_change(
    test_context,
):
    context = test_context

    register_and_verify_user(context)

    original_user = get_user(context["session_factory"])
    original_hash = original_user.password_hash

    response = confirm_password_reset(
        context["client"],
        "invalid-token-that-is-long-enough-to-pass-schema-validation",
    )

    assert response.status_code == 400

    unchanged_user = get_user(context["session_factory"])

    assert unchanged_user.password_hash == original_hash
    assert unchanged_user.token_version == 0


def test_expired_reset_token_is_rejected(test_context):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    db = context["session_factory"]()

    try:
        token_record = (
            db.query(AccountActionToken)
            .filter(
                AccountActionToken.token_hash
                == hash_action_token(raw_token),
            )
            .one()
        )

        token_record.expires_at = (
            datetime.now(timezone.utc) - timedelta(minutes=1)
        )

        db.commit()

    finally:
        db.close()

    response = confirm_password_reset(
        context["client"],
        raw_token,
    )

    assert response.status_code == 400

    unchanged_user = get_user(context["session_factory"])

    from auth.security import verify_password

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    assert unchanged_user.token_version == 0


def test_reset_token_cannot_be_reused(test_context):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    first_response = confirm_password_reset(
        context["client"],
        raw_token,
    )

    assert first_response.status_code == 200

    second_response = confirm_password_reset(
        context["client"],
        raw_token,
        "AnotherStrongPassword789!",
    )

    assert second_response.status_code == 400

    updated_user = get_user(context["session_factory"])

    from auth.security import verify_password

    assert verify_password(
        NEW_PASSWORD,
        updated_user.password_hash,
    )

    assert updated_user.token_version == 1


def test_reset_invalidates_previously_issued_access_token(test_context):
    context = test_context
    client = context["client"]

    register_and_verify_user(context)

    login_response = client.post(
        "/auth/login",
        json={
            "email": EMAIL,
            "password": CURRENT_PASSWORD,
        },
    )

    assert login_response.status_code == 200

    old_access_token = login_response.json()["access_token"]

    old_account_response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {old_access_token}",
        },
    )

    assert old_account_response.status_code == 200

    raw_token = create_reset_token(context)

    reset_response = confirm_password_reset(
        client,
        raw_token,
    )

    assert reset_response.status_code == 200

    # The old access token must no longer authenticate.
    old_token_response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {old_access_token}",
        },
    )

    assert old_token_response.status_code == 401

    # The new password must allow a fresh login.
    new_login_response = client.post(
        "/auth/login",
        json={
            "email": EMAIL,
            "password": NEW_PASSWORD,
        },
    )

    assert new_login_response.status_code == 200


def test_password_change_succeeds_if_notification_email_fails(
    test_context,
    monkeypatch,
):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    monkeypatch.setattr(
        "auth.routes.send_email",
        Mock(
            side_effect=EmailServiceError(
                "Simulated notification failure"
            )
        ),
    )

    response = confirm_password_reset(
        context["client"],
        raw_token,
    )

    # The password change is committed before notification delivery.
    assert response.status_code == 200

    updated_user = get_user(context["session_factory"])

    from auth.security import verify_password

    assert verify_password(
        NEW_PASSWORD,
        updated_user.password_hash,
    )

    assert updated_user.token_version == 1

    token_record = get_reset_token(
        context["session_factory"],
    )

    assert token_record.used_at is not None


def test_same_password_is_rejected(test_context):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    response = confirm_password_reset(
        context["client"],
        raw_token,
        CURRENT_PASSWORD,
    )

    assert response.status_code == 400

    unchanged_user = get_user(context["session_factory"])

    assert unchanged_user.token_version == 0

    from auth.security import verify_password

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    token_record = get_reset_token(
        context["session_factory"],
    )

    assert token_record.used_at is None


def test_short_new_password_is_rejected_by_schema(test_context):
    context = test_context

    register_and_verify_user(context)

    raw_token = create_reset_token(context)

    response = confirm_password_reset(
        context["client"],
        raw_token,
        "short",
    )

    assert response.status_code == 422

    unchanged_user = get_user(context["session_factory"])

    assert unchanged_user.token_version == 0

    from auth.security import verify_password

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )
