
import unittest
from uuid import uuid4
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base
from app.schemas import TransactionCreate
from models.transaction import Transaction
from services.transaction_service import create_transaction


class TestTransactionService(unittest.TestCase):

    def setUp(self):
        # Create an isolated in-memory database for each test.
        self.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool
        )

        self.Session = sessionmaker(
            bind=self.engine,
            autoflush=False,
            autocommit=False
        )

        base.metadata.create_all(bind=self.engine)
        self.db = self.Session()

    def tearDown(self):
        self.db.close()
        base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def add_previous_transaction(
        self,
        user_id,
        amount=1000,
        merchant="Known Store"
    ):
        previous_transaction = Transaction(
            transaction_id=f"HISTORY-{uuid4().hex}",
            user_id=user_id,
            amount=amount,
            currency="INR",
            merchant=merchant,
            location="Ravulapalem",
            timestamp=datetime.now(timezone.utc) - timedelta(hours=1)
        )

        self.db.add(previous_transaction)
        self.db.commit()

    def test_create_transaction(self):
        transaction_id = f"TXN-TEST-{uuid4().hex}"

        transaction_data = TransactionCreate(
            transaction_id=transaction_id,
            user_id="USER-TEST-002",
            amount=1500.50,
            merchant="Test Store",
            location="Ravulapalem"
        )

        saved_transaction = create_transaction(
            self.db,
            transaction_data
        )

        self.assertEqual(
            saved_transaction.transaction_id,
            transaction_id
        )
        self.assertEqual(saved_transaction.amount, 1500.50)
        self.assertEqual(saved_transaction.merchant, "Test Store")

    def test_duplicate_transaction_id(self):
        transaction_id = f"TXN-DUP-{uuid4().hex}"

        transaction_data = TransactionCreate(
            transaction_id=transaction_id,
            user_id="USER-TEST-003",
            amount=1500.50,
            merchant="Test Store",
            location="Ravulapalem"
        )

        create_transaction(self.db, transaction_data)

        with self.assertRaises(ValueError):
            create_transaction(self.db, transaction_data)

    def test_transaction_receives_risk_assessment(self):
        transaction_data = TransactionCreate(
            transaction_id=f"TXN-RISK-{uuid4().hex}",
            user_id="USER-RISK-001",
            amount=1500.50,
            merchant="Normal Store",
            location="Ravulapalem"
        )

        saved_transaction = create_transaction(
            self.db,
            transaction_data
        )

        # A first-time merchant adds 10 illustrative risk points.
        self.assertEqual(saved_transaction.risk_score, 10)
        self.assertEqual(saved_transaction.risk_level, "LOW")
        self.assertIn(
            "First transaction with this merchant",
            saved_transaction.risk_reasons
        )

    def test_high_amount_receives_risk_assessment(self):
        transaction_data = TransactionCreate(
            transaction_id=f"TXN-RISK-{uuid4().hex}",
            user_id="USER-RISK-002",
            amount=100000,
            merchant="Expensive Store",
            location="Ravulapalem"
        )

        saved_transaction = create_transaction(
            self.db,
            transaction_data
        )

        # 25 points for amount + 10 for a new merchant.
        self.assertEqual(saved_transaction.risk_score, 35)
        self.assertEqual(saved_transaction.risk_level, "MEDIUM")

        self.assertIn(
            "Very high transaction amount",
            saved_transaction.risk_reasons
        )

        self.assertIn(
            "First transaction with this merchant",
            saved_transaction.risk_reasons
        )

    def test_five_transactions_within_24_hours_trigger_velocity_rule(self):
        user_id = "USER-VELOCITY-001"

        # Establish five previous transactions for this user.
        for _ in range(5):
            self.add_previous_transaction(
                user_id=user_id,
                amount=1000,
                merchant="Known Store"
            )

        incoming_transaction = TransactionCreate(
            transaction_id=f"TXN-VELOCITY-{uuid4().hex}",
            user_id=user_id,
            amount=1000,
            currency="INR",
            merchant="Known Store",
            location="Ravulapalem"
        )

        saved_transaction = create_transaction(
            self.db,
            incoming_transaction
        )

        self.assertEqual(saved_transaction.risk_score, 30)
        self.assertEqual(saved_transaction.risk_level, "MEDIUM")

        self.assertIn(
            "High transaction frequency",
            saved_transaction.risk_reasons
        )


if __name__ == "__main__":
    unittest.main()
