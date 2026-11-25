
import unittest
from datetime import datetime, timezone
from uuid import UUID, uuid4
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from database.connection import base, get_db
from models.user import User


class TestRequestTracingMiddleware(unittest.TestCase):

    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )

        self.TestSessionLocal = sessionmaker(
            bind=self.engine,
            autoflush=False,
            autocommit=False,
        )

        base.metadata.create_all(bind=self.engine)

        def override_get_db():
            db = self.TestSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db

        # Prevent tests from sending real emails through Resend.
        email_patcher = patch(
            "auth.routes.send_email",
            return_value="test-email-id",
        )
        email_patcher.start()
        self.addCleanup(email_patcher.stop)

        self.client = TestClient(app)

        # Create an analyst account for authenticated API tests.
        self.email = f"middleware-{uuid4().hex}@example.com"
        self.password = "StrongPassword123!"

        register_response = self.client.post(
            "/auth/register",
            json={
                "email": self.email,
                "password": self.password,
            },
        )

        if register_response.status_code != 201:
            raise RuntimeError(
                "Unable to create middleware test account."
            )

        # Verify this test account in the isolated test database.
        db = self.TestSessionLocal()
        try:
            user = (
                db.query(User)
                .filter_by(email=self.email)
                .one()
            )
            user.email_verified = True
            user.email_verified_at = datetime.now(timezone.utc)
            db.commit()
        finally:
            db.close()

        login_response = self.client.post(
            "/auth/login",
            json={
                "email": self.email,
                "password": self.password,
            },
        )

        if login_response.status_code != 200:
            raise RuntimeError(
                "Unable to authenticate middleware test account."
            )

        self.auth_headers = {
            "Authorization": (
                f"Bearer {login_response.json()['access_token']}"
            )
        }

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def test_successful_request_receives_request_id(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn("X-Request-ID", response.headers)

        request_id = response.headers["X-Request-ID"]

        parsed_id = UUID(request_id)
        self.assertEqual(str(parsed_id), request_id)

    def test_each_request_receives_a_unique_id(self):
        first_response = self.client.get("/")
        second_response = self.client.get("/")

        first_id = first_response.headers.get("X-Request-ID")
        second_id = second_response.headers.get("X-Request-ID")

        self.assertIsNotNone(first_id)
        self.assertIsNotNone(second_id)
        self.assertNotEqual(first_id, second_id)

    def test_validation_error_receives_request_id(self):
        response = self.client.get(
            "/transactions?page=0",
            headers=self.auth_headers,
        )

        self.assertEqual(response.status_code, 422)
        self.assertIn("X-Request-ID", response.headers)

    def test_not_found_response_receives_request_id(self):
        response = self.client.get("/route-that-does-not-exist")

        self.assertEqual(response.status_code, 404)
        self.assertIn("X-Request-ID", response.headers)


if __name__ == "__main__":
    unittest.main()
