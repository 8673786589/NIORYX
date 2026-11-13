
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
from services.account_token_service import EMAIL_VERIFICATION
from services.email_service import EmailServiceError


GENERIC_MESSAGE = (
    "If an eligible account exists, "
    "a verification email will be sent shortly."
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
    """Register a user and return the registration response."""

    return context["client"].post(
        "/auth/register",
        json={
            "email": email,
            "password": "StrongPassword123!",
        },
    )


def resend_verification(client, email):
    """Call the resend-verification endpoint."""

    return client.post(
        "/auth/resend-verification",
        json={"email": email},
    )


def assert_generic_response(response):
    """Check the same public response is returned."""

    assert response.status_code == 200
    assert response.json() == {
        "message": GENERIC_MESSAGE,
    }


def age_verification_tokens(session_factory, email):
    """Move existing verification tokens outside the cooldown."""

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
            AccountActionToken.purpose == EMAIL_VERIFICATION,
        ).update(
            {"created_at": old_timestamp},
            synchronize_session=False,
        )

        db.commit()

    finally:
        db.close()


def test_unknown_email_receives_generic_response(test_context):
    client = test_context["client"]

    response = resend_verification(
        client,
        "unknown@example.com",
    )

    assert_generic_response(response)
    assert test_context["email_outbox"] == []


def test_recent_verification_email_respects_cooldown(test_context):
    context = test_context
    client = context["client"]

    registration = register_test_user(context)

    assert registration.status_code == 201
    assert len(context["email_outbox"]) == 1

    response = resend_verification(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)

    # No second email should be sent during the cooldown.
    assert len(context["email_outbox"]) == 1


def test_resend_after_cooldown_creates_new_token(test_context):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201
    assert len(context["email_outbox"]) == 1

    age_verification_tokens(
        session_factory,
        "analyst@example.com",
    )

    response = resend_verification(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)
    assert len(context["email_outbox"]) == 2

    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        tokens = (
            db.query(AccountActionToken)
            .filter(
                AccountActionToken.user_id == user.user_id,
                AccountActionToken.purpose == EMAIL_VERIFICATION,
            )
            .order_by(AccountActionToken.created_at.asc())
            .all()
        )

        assert len(tokens) == 2

        # The previous unused token must be invalidated.
        assert tokens[0].used_at is not None

        # The newly issued token must remain unused.
        assert tokens[1].used_at is None

    finally:
        db.close()


def test_verified_account_receives_generic_response(test_context):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201
    assert len(context["email_outbox"]) == 1

    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        user.email_verified = True
        user.email_verified_at = datetime.now(timezone.utc)

        db.commit()

    finally:
        db.close()

    response = resend_verification(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)

    # Already-verified users must not receive another email.
    assert len(context["email_outbox"]) == 1


def test_email_delivery_failure_does_not_expose_account_status(
    test_context,
    monkeypatch,
):
    context = test_context
    client = context["client"]
    session_factory = context["session_factory"]

    registration = register_test_user(context)

    assert registration.status_code == 201
    assert len(context["email_outbox"]) == 1

    age_verification_tokens(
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

    response = resend_verification(
        client,
        "analyst@example.com",
    )

    assert_generic_response(response)

    # The failed operation must roll back its token changes.
    db = session_factory()

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        tokens = (
            db.query(AccountActionToken)
            .filter(
                AccountActionToken.user_id == user.user_id,
                AccountActionToken.purpose == EMAIL_VERIFICATION,
            )
            .all()
        )

        assert len(tokens) == 1
        assert tokens[0].used_at is None

    finally:
        db.close()
