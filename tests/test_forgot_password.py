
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


GENERIC_MESSAGE = (
    "If an eligible account exists, "
    "a password-reset email will be sent shortly."
)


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


def register_test_user(context, email="analyst@example.com"):
    """Register a test account."""

    return context["client"].post(
        "/auth/register",
        json={
            "email": email,
            "password": "StrongPassword123!",
        },
    )


def make_user_verified(session_factory, email):
    """Mark a registered test account as verified."""

    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email=email)
            .one()
        )

        user.email_verified = True
        user.email_verified_at = datetime.now(timezone.utc)

        db.commit()

    finally:
        db.close()


def request_password_reset(client, email):
    """Call the forgot-password endpoint."""

    return client.post(
        "/auth/forgot-password",
        json={"email": email},
    )


def assert_generic_response(response):
    """Verify the generic public response."""

    assert response.status_code == 200
    assert response.json() == {
        "message": GENERIC_MESSAGE,
    }


def age_password_reset_tokens(session_factory, email):
    """Move existing reset tokens outside the cooldown."""

    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email=email)
            .one()
        )

        old_timestamp = (
            datetime.now(timezone.utc)
            - timedelta(seconds=61)
        )

        db.query(AccountActionToken).filter(
            AccountActionToken.user_id == user.user_id,
            AccountActionToken.purpose == PASSWORD_RESET,
        ).update(
            {"created_at": old_timestamp},
            synchronize_session=False,
        )

        db.commit()

    finally:
        db.close()


def get_password_reset_tokens(session_factory, email):
    """Return all password-reset token records for an account."""

    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email=email)
            .one()
        )

        return (
            db.query(AccountActionToken)
            .filter(
                AccountActionToken.user_id == user.user_id,
                AccountActionToken.purpose == PASSWORD_RESET,
            )
            .order_by(AccountActionToken.created_at.asc())
            .all()
        )

    finally:
        db.close()


def test_unknown_email_receives_generic_response(test_context):
    context = test_context

    response = request_password_reset(
        context["client"],
        "unknown@example.com",
    )

    assert_generic_response(response)
    assert context["email_outbox"] == []


def test_unverified_account_receives_generic_response(test_context):
    context = test_context

    registration = register_test_user(context)

    assert registration.status_code == 201

    # Ignore the registration verification email.
    context["email_outbox"].clear()

    response = request_password_reset(
        context["client"],
        "analyst@example.com",
    )

    assert_generic_response(response)
    assert context["email_outbox"] == []

    assert get_password_reset_tokens(
        context["session_factory"],
        "analyst@example.com",
    ) == []


def test_verified_account_receives_password_reset_email(test_context):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201

    make_user_verified(
        session_factory,
        "analyst@example.com",
    )

    context["email_outbox"].clear()

    response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)

    assert len(context["email_outbox"]) == 1

    email = context["email_outbox"][0]

    assert email["to"] == "analyst@example.com"
    assert email["subject"] == "Reset your NIORYX password"
    assert "Reset password" in email["html"]
    assert "15 minutes" in email["html"]

    # Confirm the raw token is sent in the email URL.
    token_match = re.search(
        r'href="[^"]*#token=([^"]+)"',
        email["html"],
    )

    assert token_match is not None

    raw_token = token_match.group(1)

    assert len(raw_token) >= 32

    tokens = get_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    assert len(tokens) == 1

    # Only the token hash must be stored in the database.
    assert tokens[0].token_hash == hash_action_token(raw_token)
    assert raw_token not in tokens[0].token_hash

    assert tokens[0].used_at is None


def test_recent_password_reset_email_respects_cooldown(test_context):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201

    make_user_verified(
        session_factory,
        "analyst@example.com",
    )

    context["email_outbox"].clear()

    first_response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(first_response)
    assert len(context["email_outbox"]) == 1

    second_response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(second_response)

    # No second email should be sent during the cooldown.
    assert len(context["email_outbox"]) == 1

    tokens = get_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    assert len(tokens) == 1


def test_request_after_cooldown_invalidates_previous_token(test_context):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201

    make_user_verified(
        session_factory,
        "analyst@example.com",
    )

    context["email_outbox"].clear()

    first_response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(first_response)
    assert len(context["email_outbox"]) == 1

    age_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    second_response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(second_response)
    assert len(context["email_outbox"]) == 2

    tokens = get_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    assert len(tokens) == 2

    # The earlier unused token must be invalidated.
    assert tokens[0].used_at is not None

    # The newly issued token must remain unused.
    assert tokens[1].used_at is None


def test_email_delivery_failure_rolls_back_token_changes(
    test_context,
    monkeypatch,
):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201

    make_user_verified(
        session_factory,
        "analyst@example.com",
    )

    context["email_outbox"].clear()

    first_response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(first_response)

    tokens_before_failure = get_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    assert len(tokens_before_failure) == 1
    assert tokens_before_failure[0].used_at is None

    age_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    monkeypatch.setattr(
        "auth.routes.send_email",
        Mock(
            side_effect=EmailServiceError(
                "Simulated email delivery failure"
            )
        ),
    )

    response = request_password_reset(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)

    # The failed operation must roll back its token changes.
    tokens_after_failure = get_password_reset_tokens(
        session_factory,
        "analyst@example.com",
    )

    assert len(tokens_after_failure) == 1
    assert tokens_after_failure[0].used_at is None
