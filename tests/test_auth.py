
import re
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlsplit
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
    EMAIL_VERIFICATION,
    hash_action_token,
)
from services.email_service import EmailServiceError


@pytest.fixture
def email_outbox():
    """Collect mocked emails without contacting Resend."""
    return []


@pytest.fixture
def client(monkeypatch, email_outbox):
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
        yield test_client

    app.dependency_overrides.clear()
    base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def mark_user_email_verified(email):
    """Verify a test account directly in the isolated test database."""
    db_override = app.dependency_overrides[get_db]
    db = next(db_override())

    try:
        user = db.query(User).filter_by(email=email).one()
        user.email_verified = True
        user.email_verified_at = datetime.now(timezone.utc)
        db.commit()
    finally:
        db.close()


def extract_verification_token(email_outbox):
    """Extract the test token from the mocked verification email."""
    assert email_outbox

    html = email_outbox[-1]["html"]

    match = re.search(r'href="([^"]+)"', html)
    assert match is not None

    verification_url = match.group(1)
    fragment = urlsplit(verification_url).fragment
    token = parse_qs(fragment).get("token", [None])[0]

    assert token
    return token


def test_register_user_successfully(client, email_outbox):
    response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 201

    data = response.json()

    assert data["email"] == "analyst@example.com"
    assert data["email_verification_required"] is True
    assert "verify" in data["message"].lower()

    assert len(email_outbox) == 1
    assert email_outbox[0]["to"] == "analyst@example.com"
    assert "verify-email" in email_outbox[0]["html"]


def test_registration_creates_unverified_analyst_account(client):
    response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 201

    login_response = client.post(
        "/auth/login",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert login_response.status_code == 403

    db_override = app.dependency_overrides[get_db]
    db = next(db_override())

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        assert user.role == "analyst"
        assert user.email_verified is False
        assert user.email_verified_at is None
    finally:
        db.close()


def test_registration_stores_only_token_hash(client, email_outbox):
    client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    raw_token = extract_verification_token(email_outbox)

    db_override = app.dependency_overrides[get_db]
    db = next(db_override())

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        token_record = (
            db.query(AccountActionToken)
            .filter_by(
                user_id=user.user_id,
                purpose=EMAIL_VERIFICATION,
            )
            .one()
        )

        assert user.role == "analyst"
        assert user.email_verified is False
        assert user.email_verified_at is None

        assert token_record.token_hash == hash_action_token(raw_token)
        assert token_record.token_hash != raw_token
    finally:
        db.close()


def test_duplicate_registration_is_rejected(client):
    payload = {
        "email": "analyst@example.com",
        "password": "StrongPassword123!",
    }

    first_response = client.post("/auth/register", json=payload)
    second_response = client.post("/auth/register", json=payload)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_weak_password_is_rejected(client):
    response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "weak",
        },
    )

    assert response.status_code == 422


def test_login_returns_access_token(client):
    registration_response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert registration_response.status_code == 201

    mark_user_email_verified("analyst@example.com")

    response = client.post(
        "/auth/login",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["token_type"] == "bearer"
    assert data["access_token"]
    assert data["expires_in"] == 1800


def test_invalid_login_is_rejected(client):
    response = client.post(
        "/auth/login",
        json={
            "email": "unknown@example.com",
            "password": "WrongPassword123!",
        },
    )

    assert response.status_code == 401


def test_account_endpoint_requires_authentication(client):
    response = client.get("/auth/me")
    assert response.status_code == 401


def test_authenticated_user_can_access_account(client):
    registration_response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert registration_response.status_code == 201

    mark_user_email_verified("analyst@example.com")

    login_response = client.post(
        "/auth/login",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert login_response.status_code == 200

    token = login_response.json()["access_token"]

    response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == "analyst@example.com"
    assert response.json()["role"] == "analyst"


def test_email_verification_successfully_activates_account(
    client,
    email_outbox,
):
    client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    token = extract_verification_token(email_outbox)

    response = client.post(
        "/auth/verify-email/confirm",
        json={"token": token},
    )

    assert response.status_code == 200
    assert "verified" in response.json()["message"].lower()

    db_override = app.dependency_overrides[get_db]
    db = next(db_override())

    try:
        user = (
            db.query(User)
            .filter_by(email="analyst@example.com")
            .one()
        )

        assert user.email_verified is True
        assert user.email_verified_at is not None
    finally:
        db.close()


def test_verification_token_cannot_be_reused(client, email_outbox):
    client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!",
        },
    )

    token = extract_verification_token(email_outbox)

    first_response = client.post(
        "/auth/verify-email/confirm",
        json={"token": token},
    )

    second_response = client.post(
        "/auth/verify-email/confirm",
        json={"token": token},
    )

    assert first_response.status_code == 200
    assert second_response.status_code == 400


def test_invalid_verification_token_is_rejected(client):
    response = client.post(
        "/auth/verify-email/confirm",
        json={
            "token": "invalid-verification-token-" + "x" * 20,
        },
    )

    assert response.status_code == 400


def test_registration_rolls_back_when_email_delivery_fails(
    client,
    monkeypatch,
):
    monkeypatch.setattr(
        "auth.routes.send_email",
        Mock(
            side_effect=EmailServiceError(
                "Simulated email delivery failure"
            )
        ),
    )

    response = client.post(
        "/auth/register",
        json={
            "email": "failure@example.com",
            "password": "StrongPassword123!",
        },
    )

    assert response.status_code == 503

    db_override = app.dependency_overrides[get_db]
    db = next(db_override())

    try:
        user = (
            db.query(User)
            .filter_by(email="failure@example.com")
            .first()
        )

        assert user is None
    finally:
        db.close()
