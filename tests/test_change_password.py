
from unittest.mock import Mock
from datetime import datetime, timezone

import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base, get_db
from main import app
from models.user import User
from auth.security import verify_password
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


def get_user(session_factory):
    """Retrieve the test account."""

    db = session_factory()

    try:
        return (
            db.query(User)
            .filter_by(email=EMAIL)
            .one()
        )

    finally:
        db.close()


def login(client, password=CURRENT_PASSWORD):
    """Authenticate the test account."""

    return client.post(
        "/auth/login",
        json={
            "email": EMAIL,
            "password": password,
        },
    )


def change_password(
    client,
    access_token,
    current_password=CURRENT_PASSWORD,
    new_password=NEW_PASSWORD,
):
    """Call the authenticated change-password endpoint."""

    return client.post(
        "/auth/change-password",
        headers={
            "Authorization": f"Bearer {access_token}",
        },
        json={
            "current_password": current_password,
            "new_password": new_password,
        },
    )


def test_authenticated_user_can_change_password(test_context):
    context = test_context

    register_and_verify_user(context)

    login_response = login(context["client"])

    assert login_response.status_code == 200

    access_token = login_response.json()["access_token"]

    response = change_password(
        context["client"],
        access_token,
    )

    assert response.status_code == 200

    assert response.json() == {
        "message": (
            "Your password has been changed successfully. "
            "Please log in again using your new password."
        ),
    }

    updated_user = get_user(context["session_factory"])

    assert verify_password(
        NEW_PASSWORD,
        updated_user.password_hash,
    )

    assert not verify_password(
        CURRENT_PASSWORD,
        updated_user.password_hash,
    )

    assert updated_user.token_version == 1

    assert len(context["email_outbox"]) == 1

    notification = context["email_outbox"][0]

    assert notification["to"] == EMAIL
    assert notification["subject"] == "Your NIORYX password was changed"


def test_change_password_requires_authentication(test_context):
    context = test_context

    register_and_verify_user(context)

    response = context["client"].post(
        "/auth/change-password",
        json={
            "current_password": CURRENT_PASSWORD,
            "new_password": NEW_PASSWORD,
        },
    )

    assert response.status_code == 401

    unchanged_user = get_user(context["session_factory"])

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    assert unchanged_user.token_version == 0
    assert context["email_outbox"] == []


def test_incorrect_current_password_is_rejected(test_context):
    context = test_context

    register_and_verify_user(context)

    login_response = login(context["client"])

    assert login_response.status_code == 200

    access_token = login_response.json()["access_token"]

    response = change_password(
        context["client"],
        access_token,
        current_password="IncorrectPassword123!",
    )

    assert response.status_code == 400

    unchanged_user = get_user(context["session_factory"])

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    assert unchanged_user.token_version == 0
    assert context["email_outbox"] == []


def test_same_password_is_rejected(test_context):
    context = test_context

    register_and_verify_user(context)

    login_response = login(context["client"])

    assert login_response.status_code == 200

    access_token = login_response.json()["access_token"]

    response = change_password(
        context["client"],
        access_token,
        new_password=CURRENT_PASSWORD,
    )

    assert response.status_code == 400

    unchanged_user = get_user(context["session_factory"])

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    assert unchanged_user.token_version == 0
    assert context["email_outbox"] == []


def test_password_change_invalidates_existing_access_token(test_context):
    context = test_context
    client = context["client"]

    register_and_verify_user(context)

    login_response = login(client)

    assert login_response.status_code == 200

    old_access_token = login_response.json()["access_token"]

    account_before_change = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {old_access_token}",
        },
    )

    assert account_before_change.status_code == 200

    change_response = change_password(
        client,
        old_access_token,
    )

    assert change_response.status_code == 200

    old_token_response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {old_access_token}",
        },
    )

    assert old_token_response.status_code == 401

    new_login_response = login(
        client,
        password=NEW_PASSWORD,
    )

    assert new_login_response.status_code == 200


def test_password_change_succeeds_if_notification_email_fails(
    test_context,
    monkeypatch,
):
    context = test_context

    register_and_verify_user(context)

    login_response = login(context["client"])

    assert login_response.status_code == 200

    access_token = login_response.json()["access_token"]

    monkeypatch.setattr(
        "auth.routes.send_email",
        Mock(
            side_effect=EmailServiceError(
                "Simulated notification failure"
            )
        ),
    )

    response = change_password(
        context["client"],
        access_token,
    )

    assert response.status_code == 200

    updated_user = get_user(context["session_factory"])

    assert verify_password(
        NEW_PASSWORD,
        updated_user.password_hash,
    )

    assert updated_user.token_version == 1


def test_short_new_password_is_rejected_by_schema(test_context):
    context = test_context

    register_and_verify_user(context)

    login_response = login(context["client"])

    assert login_response.status_code == 200

    access_token = login_response.json()["access_token"]

    response = change_password(
        context["client"],
        access_token,
        new_password="short",
    )

    assert response.status_code == 422

    unchanged_user = get_user(context["session_factory"])

    assert verify_password(
        CURRENT_PASSWORD,
        unchanged_user.password_hash,
    )

    assert unchanged_user.token_version == 0
