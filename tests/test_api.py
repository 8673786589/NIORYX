
import unittest
from uuid import uuid4
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from main import app
from database.connection import base, get_db
from models.transaction import Transaction


class TestTransactionAPI(unittest.TestCase):

    def setUp(self):
        # Create an isolated temporary database for API tests.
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

        # Connect FastAPI to the temporary test database.
        def override_get_db():
            db = self.TestSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db

        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def add_test_transaction(
        self,
        user_id,
        risk_level,
        seconds_ago=0
    ):
        # Insert test data directly into the temporary database.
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

    def test_valid_transaction_returns_201(self):
        response = self.client.post(
            "/transactions",
            json={
                "transaction_id": f"API-TEST-{uuid4().hex}",
                "user_id": f"API-USER-{uuid4().hex}",
                "amount": 5000,
                "currency": "INR",
                "merchant": "API Test Store",
                "location": "Ravulapalem"
            }
        )

        self.assertEqual(response.status_code, 201)

        data = response.json()

        self.assertEqual(data["amount"], 5000)
        self.assertEqual(data["risk_score"], 10)
        self.assertEqual(data["risk_level"], "LOW")
        self.assertIn(
            "First transaction with this merchant",
            data["risk_reasons"]
        )

    def test_negative_amount_returns_422(self):
        response = self.client.post(
            "/transactions",
            json={
                "transaction_id": f"API-TEST-{uuid4().hex}",
                "user_id": "API-USER-002",
                "amount": -500,
                "currency": "INR",
                "merchant": "Test Store",
                "location": "Ravulapalem"
            }
        )

        self.assertEqual(response.status_code, 422)

    def test_missing_merchant_returns_422(self):
        response = self.client.post(
            "/transactions",
            json={
                "transaction_id": f"API-TEST-{uuid4().hex}",
                "user_id": "API-USER-003",
                "amount": 500,
                "currency": "INR",
                "location": "Ravulapalem"
            }
        )

        self.assertEqual(response.status_code, 422)

    def test_invalid_currency_length_returns_422(self):
        response = self.client.post(
            "/transactions",
            json={
                "transaction_id": f"API-TEST-{uuid4().hex}",
                "user_id": "API-USER-004",
                "amount": 500,
                "currency": "IN",
                "merchant": "Test Store",
                "location": "Ravulapalem"
            }
        )

        self.assertEqual(response.status_code, 422)

    def test_get_transactions_returns_200(self):
        response = self.client.get("/transactions")

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertIsInstance(data, dict)
        self.assertEqual(data["page"], 1)
        self.assertEqual(data["page_size"], 20)
        self.assertEqual(data["total_transactions"], 0)
        self.assertEqual(data["total_pages"], 0)
        self.assertIsInstance(data["transactions"], list)

    def test_pagination_returns_requested_number_of_transactions(self):
        for seconds in range(3):
            self.add_test_transaction(
                user_id="PAGE-USER",
                risk_level="LOW",
                seconds_ago=seconds
            )

        response = self.client.get(
            "/transactions?page=1&page_size=2"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["page"], 1)
        self.assertEqual(data["page_size"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(data["total_pages"], 2)
        self.assertEqual(len(data["transactions"]), 2)

    def test_second_page_returns_remaining_transaction(self):
        for seconds in range(3):
            self.add_test_transaction(
                user_id="PAGE-USER",
                risk_level="LOW",
                seconds_ago=seconds
            )

        response = self.client.get(
            "/transactions?page=2&page_size=2"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["page"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(len(data["transactions"]), 1)

    def test_user_filter_returns_only_matching_transactions(self):
        self.add_test_transaction("USER-A", "LOW")
        self.add_test_transaction("USER-A", "MEDIUM")
        self.add_test_transaction("USER-B", "HIGH")

        response = self.client.get(
            "/transactions?user_id=USER-A"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["total_transactions"], 2)

        for transaction in data["transactions"]:
            self.assertEqual(transaction["user_id"], "USER-A")

    def test_risk_filter_returns_only_matching_transactions(self):
        self.add_test_transaction("RISK-USER-1", "LOW")
        self.add_test_transaction("RISK-USER-2", "MEDIUM")
        self.add_test_transaction("RISK-USER-3", "HIGH")

        response = self.client.get(
            "/transactions?risk_level=MEDIUM"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["total_transactions"], 1)

        for transaction in data["transactions"]:
            self.assertEqual(transaction["risk_level"], "MEDIUM")

    def test_invalid_risk_level_returns_422(self):
        response = self.client.get(
            "/transactions?risk_level=UNKNOWN"
        )

        self.assertEqual(response.status_code, 422)

    def test_out_of_range_page_returns_empty_transactions(self):
        for seconds in range(3):
            self.add_test_transaction(
                user_id="EDGE-USER",
                risk_level="LOW",
                seconds_ago=seconds
            )

        response = self.client.get(
            "/transactions?page=100&page_size=2"
        )

        self.assertEqual(response.status_code, 200)

        data = response.json()

        self.assertEqual(data["page"], 100)
        self.assertEqual(data["page_size"], 2)
        self.assertEqual(data["total_transactions"], 3)
        self.assertEqual(data["total_pages"], 2)
        self.assertEqual(data["transactions"], [])

    def test_page_zero_returns_422(self):
        response = self.client.get(
            "/transactions?page=0"
        )

        self.assertEqual(response.status_code, 422)

    def test_page_size_above_limit_returns_422(self):
        response = self.client.get(
            "/transactions?page_size=101"
        )

        self.assertEqual(response.status_code, 422)

    def test_unexpected_server_error_returns_500(self):

        # Simulate an unexpected database dependency failure.
        def broken_get_db():
            raise RuntimeError("Simulated database failure")

        app.dependency_overrides[get_db] = broken_get_db

        # Prevent the test client from re-raising the server exception.
        with TestClient(
            app,
            raise_server_exceptions=False
        ) as error_client:

            response = error_client.get("/transactions")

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


if __name__ == "__main__":
    unittest.main()
