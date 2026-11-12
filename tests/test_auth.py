
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base, get_db
from main import app
from models.user import User


@pytest.fixture
def client():
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine
    )

    base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


def test_register_user_successfully(client):
    response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!"
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["email"] == "analyst@example.com"
    assert data["role"] == "analyst"
    assert data["is_active"] is True
    assert "password_hash" not in data


def test_duplicate_registration_is_rejected(client):
    payload = {
        "email": "analyst@example.com",
        "password": "StrongPassword123!"
    }

    first_response = client.post(
        "/auth/register",
        json=payload
    )

    second_response = client.post(
        "/auth/register",
        json=payload
    )

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_weak_password_is_rejected(client):
    response = client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "weak"
        }
    )

    assert response.status_code == 422


def test_login_returns_access_token(client):
    client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!"
        }
    )

    response = client.post(
        "/auth/login",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!"
        }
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
            "password": "WrongPassword123!"
        }
    )

    assert response.status_code == 401


def test_account_endpoint_requires_authentication(client):
    response = client.get("/auth/me")

    assert response.status_code == 401


def test_authenticated_user_can_access_account(client):
    client.post(
        "/auth/register",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!"
        }
    )

    login_response = client.post(
        "/auth/login",
        json={
            "email": "analyst@example.com",
            "password": "StrongPassword123!"
        }
    )

    token = login_response.json()["access_token"]

    response = client.get(
        "/auth/me",
        headers={
            "Authorization": f"Bearer {token}"
        }
    )

    assert response.status_code == 200
    assert response.json()["email"] == "analyst@example.com"
    assert response.json()["role"] == "analyst"
