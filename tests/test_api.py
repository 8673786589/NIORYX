
import unittest
from uuid import uuid4
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from database.connection import base, get_db
from models.transaction import Transaction
from models.user import User
from auth.security import hash_password


class TestTransactionAPI(unittest.TestCase):

    def setUp(self):
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool
        )

        self.TestSessionLocal = sessionmaker(
            bind=self.engine,
            autoflush=False,
            autocommit=False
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
            return_value="test-email-id"
        )
        email_patcher.start()
        self.addCleanup(email_patcher.stop)

        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def create_account(self, role="analyst"):
        email = f"{role}-{uuid4().hex}@example.com"
        password = "StrongPassword123!"

        if role == "analyst":
            response = self.client.post(
                "/auth/register",
                json={"email": email, "password": password}
            )
            self.assertEqual(response.status_code, 201)

        # Test accounts are verified directly in the isolated test DB.
        # This does not bypass verification in the production application.
        db = self.TestSessionLocal()

        try:
            user = (
                db.query(User)
                .filter(User.email == email)
                .first()
            )

            if role != "analyst":
                user = User(
                    email=email,
                    password_hash=hash_password(password),
                    role=role,
                    is_active=True,
                    email_verified=True,
                    email_verified_at=datetime.now(timezone.utc),
                )
                db.add(user)

            self.assertIsNotNone(user)

            user.email_verified = True
            user.email_verified_at = datetime.now(timezone.utc)

            db.commit()

        finally:
            db.close()

        login_response = self.client.post(
            "/auth/login",
            json={"email": email, "password": password}
        )
        self.assertEqual(
            login_response.status_code,
            200,
            msg=f"Test account login failed: {login_response.text}"
        )

        token = login_response.json()["access_token"]

        account_response = self.client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        self.assertEqual(account_response.status_code, 200)

        return {
            "user_id": account_response.json()["user_id"],
            "token": token
        }

    def auth_headers(self, account):
        return {"Authorization": f"Bearer {account['token']}"}

    def add_test_transaction(self, user_id, risk_level, seconds_ago=0):
        db = self.TestSessionLocal()

        transaction = Transaction(
            transaction_id=f"API-SEED-{uuid4().hex}",
            user_id=user_id,
            amount=5000,
            currency="INR",
            merchant="Test Merchant",
            location="Ravulapalem",
            timestamp=(
                datetime.now(timezone.utc)
                - timedelta(seconds=seconds_ago)
            ),
            risk_score=10,
            risk_level=risk_level,
            risk_reasons=[]
        )

        db.add(transaction)
        db.commit()
        db.close()

    def transaction_payload(self):
        return {
            "transaction_id": f"API-TEST-{uuid4().hex}",
            "amount": 5000,
            "currency": "INR",
            "merchant": "API Test Store",
            "location": "Ravulapalem"
        }

    # --------------------------------------------------
    # LEGACY TRANSACTION API TESTS
    # --------------------------------------------------

    def test_valid_transaction_returns_201(self):
        account = self.create_account()

        response = self.client.post(
            "/transactions",
            headers=self.auth_headers(account),
            json=self.transaction_payload()
        )

        self.assertEqual(response.status_code, 201)
        data = response.json()
        self.assertEqual(data["amount"], 5000)
        self.assertEqual(data["user_id"], account["user_id"])
        self.assertEqual(data["risk_score"], 10)
        self.assertEqual(data["risk_level"], "LOW")
        self.assertIn(
            "First transaction with this merchant",
            data["risk_reasons"]
        )

    def test_client_cannot_choose_transaction_owner(self):
        account = self.create_account()
        payload = self.transaction_payload()
        payload["user_id"] = "SOMEONE-ELSE"

        response = self.client.post(
            "/transactions",
            headers=self.auth_headers(account),
            json=payload
        )

        self.assertEqual(response.status_code, 422)

    def test_unauthenticated_transaction_creation_is_rejected(self):
        response = self.client.post(
            "/transactions",
            json=self.transaction_payload()
        )
        self.assertEqual(response.status_code, 401)

    def test_negative_amount_returns_422(self):
        account = self.create_account()
        payload = self.transaction_payload()
        payload["amount"] = -500

        response = self.client.post(
            "/transactions",
            headers=self.auth_headers(account),
            json=payload
        )
        self.assertEqual(response.status_code, 422)

    def test_missing_merchant_returns_422(self):
        account = self.create_account()
        payload = self.transaction_payload()
        del payload["merchant"]

        response = self.client.post(
            "/transactions",
            headers=self.auth_headers(account),
            json=payload
        )
        self.assertEqual(response.status_code, 422)

    def test_invalid_currency_length_returns_422(self):
        account = self.create_account()
        payload = self.transaction_payload()
        payload["currency"] = "IN"

        response = self.client.post(
            "/transactions",
            headers=self.auth_headers(account),
            json=payload
        )
        self.assertEqual(response.status_code, 422)

    def test_get_transactions_returns_200(self):
        account = self.create_account()

        response = self.client.get(
            "/transactions",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["page"], 1)
        self.assertEqual(data["page_size"], 20)
        self.assertEqual(data["total_transactions"], 0)
        self.assertEqual(data["total_pages"], 0)
        self.assertIsInstance(data["transactions"], list)

    def test_unauthenticated_transaction_listing_is_public(self):
        # Design decision: transaction data is public and read-only.
        response = self.client.get("/transactions")
        self.assertEqual(response.status_code, 200)

    def test_pagination_returns_requested_number_of_transactions(self):
        account = self.create_account()

        for seconds in range(3):
            self.add_test_transaction(account["user_id"], "LOW", seconds)

        response = self.client.get(
            "/transactions?page=1&page_size=2",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["page"], 1)
        self.assertEqual(data["page_size"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(data["total_pages"], 2)
        self.assertEqual(len(data["transactions"]), 2)

    def test_second_page_returns_remaining_transaction(self):
        account = self.create_account()

        for seconds in range(3):
            self.add_test_transaction(account["user_id"], "LOW", seconds)

        response = self.client.get(
            "/transactions?page=2&page_size=2",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["page"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(len(data["transactions"]), 1)

    def test_user_filter_cannot_access_another_user(self):
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            f"/transactions?user_id={account_b['user_id']}",
            headers=self.auth_headers(account_a)
        )
        self.assertEqual(response.status_code, 403)

    def test_analyst_sees_only_own_transactions(self):
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            "/transactions",
            headers=self.auth_headers(account_a)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_transactions"], 1)
        self.assertEqual(
            data["transactions"][0]["user_id"],
            account_a["user_id"]
        )

    def test_analyst_can_filter_own_transactions(self):
        account = self.create_account()
        self.add_test_transaction(account["user_id"], "LOW")
        self.add_test_transaction(account["user_id"], "HIGH")

        response = self.client.get(
            f"/transactions?user_id={account['user_id']}",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total_transactions"], 2)

    def test_risk_filter_returns_only_matching_transactions(self):
        account = self.create_account()

        for level in ["LOW", "MEDIUM", "HIGH"]:
            self.add_test_transaction(account["user_id"], level)

        response = self.client.get(
            "/transactions?risk_level=MEDIUM",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_transactions"], 1)

        for transaction in data["transactions"]:
            self.assertEqual(transaction["risk_level"], "MEDIUM")

    def test_invalid_risk_level_returns_422(self):
        account = self.create_account()

        response = self.client.get(
            "/transactions?risk_level=UNKNOWN",
            headers=self.auth_headers(account)
        )
        self.assertEqual(response.status_code, 422)

    def test_out_of_range_page_returns_empty_transactions(self):
        account = self.create_account()

        for seconds in range(3):
            self.add_test_transaction(account["user_id"], "LOW", seconds)

        response = self.client.get(
            "/transactions?page=100&page_size=2",
            headers=self.auth_headers(account)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["page"], 100)
        self.assertEqual(data["page_size"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(data["total_pages"], 2)
        self.assertEqual(data["transactions"], [])

    def test_page_zero_returns_422(self):
        account = self.create_account()

        response = self.client.get(
            "/transactions?page=0",
            headers=self.auth_headers(account)
        )
        self.assertEqual(response.status_code, 422)

    def test_page_size_above_limit_returns_422(self):
        account = self.create_account()

        response = self.client.get(
            "/transactions?page_size=101",
            headers=self.auth_headers(account)
        )
        self.assertEqual(response.status_code, 422)

    def test_admin_can_view_all_transactions(self):
        admin = self.create_account(role="admin")
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            "/transactions",
            headers=self.auth_headers(admin)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total_transactions"], 2)

    def test_admin_can_filter_by_user_id(self):
        admin = self.create_account(role="admin")
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            f"/transactions?user_id={account_a['user_id']}",
            headers=self.auth_headers(admin)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total_transactions"], 1)

    def test_unexpected_server_error_returns_500(self):
        account = self.create_account()

        def broken_get_db():
            raise RuntimeError("Simulated database failure")

        app.dependency_overrides[get_db] = broken_get_db

        with TestClient(app, raise_server_exceptions=False) as error_client:
            response = error_client.get(
                "/transactions",
                headers=self.auth_headers(account)
            )

        self.assertEqual(response.status_code, 500)
        data = response.json()
        self.assertEqual(data["success"], False)
        self.assertEqual(
            data["error"]["code"],
            "INTERNAL_SERVER_ERROR"
        )
        self.assertEqual(
            data["error"]["message"],
            "An unexpected server error occurred."
        )
        self.assertIsNone(data["error"]["details"])

    # --------------------------------------------------
    # API V1 SECURITY TESTS
    # --------------------------------------------------

    def test_v1_unauthenticated_listing_is_public(self):
        # Public read-only listing; creating transactions still needs login.
        response = self.client.get("/api/v1/transactions")
        self.assertEqual(response.status_code, 200)

    def test_v1_unauthenticated_creation_is_rejected(self):
        response = self.client.post(
            "/api/v1/transactions",
            json=self.transaction_payload()
        )
        self.assertEqual(response.status_code, 401)

    def test_v1_transaction_creation_uses_authenticated_owner(self):
        account = self.create_account()

        response = self.client.post(
            "/api/v1/transactions",
            headers=self.auth_headers(account),
            json=self.transaction_payload()
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["user_id"], account["user_id"])

    def test_v1_client_cannot_choose_transaction_owner(self):
        account = self.create_account()
        payload = self.transaction_payload()
        payload["user_id"] = "SOMEONE-ELSE"

        response = self.client.post(
            "/api/v1/transactions",
            headers=self.auth_headers(account),
            json=payload
        )
        self.assertEqual(response.status_code, 422)

    def test_v1_analyst_sees_only_own_transactions(self):
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            "/api/v1/transactions",
            headers=self.auth_headers(account_a)
        )

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["total_transactions"], 1)
        self.assertEqual(
            data["transactions"][0]["user_id"],
            account_a["user_id"]
        )

    def test_v1_analyst_cannot_filter_another_user(self):
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            f"/api/v1/transactions?user_id={account_b['user_id']}",
            headers=self.auth_headers(account_a)
        )
        self.assertEqual(response.status_code, 403)

    def test_v1_admin_can_view_all_transactions(self):
        admin = self.create_account(role="admin")
        account_a = self.create_account()
        account_b = self.create_account()

        self.add_test_transaction(account_a["user_id"], "LOW")
        self.add_test_transaction(account_b["user_id"], "HIGH")

        response = self.client.get(
            "/api/v1/transactions",
            headers=self.auth_headers(admin)
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["total_transactions"], 2)


if __name__ == "__main__":
    unittest.main()
