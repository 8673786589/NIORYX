
import unittest
from datetime import datetime, timedelta, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database.connection import base
from models.transaction import Transaction
from services.transaction_intelligence_service import (
    get_transaction_intelligence
)


class TestTransactionIntelligence(unittest.TestCase):

    def setUp(self):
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

        self.reference_time = datetime.now(timezone.utc)

        self.incoming_transaction = Transaction(
            transaction_id="INCOMING-001",
            user_id="USER-001",
            amount=5000,
            currency="INR",
            merchant="New Store",
            location="Ravulapalem",
            timestamp=self.reference_time
        )

    def tearDown(self):
        self.db.close()
        base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def add_previous_transaction(
        self,
        transaction_id,
        days_ago,
        amount=1000,
        user_id="USER-001",
        currency="INR",
        merchant="Test Store",
        location="Ravulapalem"
    ):
        previous_transaction = Transaction(
            transaction_id=transaction_id,
            user_id=user_id,
            amount=amount,
            currency=currency,
            merchant=merchant,
            location=location,
            timestamp=self.reference_time - timedelta(
                days=days_ago
            )
        )

        self.db.add(previous_transaction)
        self.db.commit()

        return previous_transaction

    def analyse(self):
        return get_transaction_intelligence(
            self.db,
            self.incoming_transaction
        )

    def test_no_previous_transactions(self):
        result = self.analyse()

        self.assertEqual(result["transactions_24h"], 0)
        self.assertEqual(result["transactions_7d"], 0)
        self.assertEqual(result["transactions_30d"], 0)
        self.assertEqual(result["spending_30d"], 0)
        self.assertIsNone(result["average_amount_30d"])
        self.assertIsNone(result["median_amount_30d"])
        self.assertTrue(result["is_new_merchant"])
        self.assertFalse(result["is_new_location"])

    def test_transaction_within_24_hours(self):
        self.add_previous_transaction(
            "HISTORY-001", 0.5, amount=1200
        )

        result = self.analyse()

        self.assertEqual(result["transactions_24h"], 1)
        self.assertEqual(result["transactions_7d"], 1)
        self.assertEqual(result["transactions_30d"], 1)
        self.assertEqual(result["spending_24h"], 1200)

    def test_transaction_within_7_days(self):
        self.add_previous_transaction(
            "HISTORY-002", 3, amount=2000
        )

        result = self.analyse()

        self.assertEqual(result["transactions_24h"], 0)
        self.assertEqual(result["transactions_7d"], 1)
        self.assertEqual(result["transactions_30d"], 1)
        self.assertEqual(result["spending_7d"], 2000)

    def test_transaction_within_30_days(self):
        self.add_previous_transaction(
            "HISTORY-003", 15, amount=3000
        )

        result = self.analyse()

        self.assertEqual(result["transactions_24h"], 0)
        self.assertEqual(result["transactions_7d"], 0)
        self.assertEqual(result["transactions_30d"], 1)
        self.assertEqual(result["spending_30d"], 3000)

    def test_transaction_outside_30_days(self):
        self.add_previous_transaction(
            "HISTORY-004", 31, amount=4000
        )

        result = self.analyse()

        self.assertEqual(result["transactions_30d"], 0)
        self.assertEqual(result["spending_30d"], 0)
        self.assertIsNone(result["average_amount_30d"])
        self.assertIsNone(result["median_amount_30d"])

    def test_different_users_are_separated(self):
        self.add_previous_transaction(
            "HISTORY-005",
            1,
            amount=9000,
            user_id="USER-OTHER"
        )

        result = self.analyse()

        self.assertEqual(result["transactions_30d"], 0)
        self.assertEqual(result["spending_30d"], 0)

    def test_different_currencies_are_separated(self):
        self.add_previous_transaction(
            "HISTORY-006",
            1,
            amount=9000,
            currency="USD"
        )

        result = self.analyse()

        self.assertEqual(result["transactions_30d"], 0)
        self.assertEqual(result["spending_30d"], 0)

    def test_average_amount_calculation(self):
        self.add_previous_transaction(
            "HISTORY-007", 2, amount=1000
        )

        self.add_previous_transaction(
            "HISTORY-008", 5, amount=3000
        )

        result = self.analyse()

        self.assertEqual(result["average_amount_30d"], 2000)

    def test_existing_merchant_detection(self):
        self.add_previous_transaction(
            "HISTORY-009",
            5,
            merchant="Test Store"
        )

        self.incoming_transaction.merchant = "test store"

        result = self.analyse()

        self.assertFalse(result["is_new_merchant"])

    def test_new_merchant_detection(self):
        self.add_previous_transaction(
            "HISTORY-010",
            5,
            merchant="Old Store"
        )

        self.incoming_transaction.merchant = "New Store"

        result = self.analyse()

        self.assertTrue(result["is_new_merchant"])

    def test_merchant_used_60_days_ago_is_not_new(self):
        self.add_previous_transaction(
            "HISTORY-011",
            60,
            merchant="Old Store"
        )

        self.incoming_transaction.merchant = "Old Store"

        result = self.analyse()

        self.assertFalse(result["is_new_merchant"])
        self.assertEqual(result["transactions_30d"], 0)

    def test_incoming_transaction_is_excluded(self):
        result = self.analyse()

        self.assertEqual(result["transactions_30d"], 0)
        self.assertEqual(result["spending_30d"], 0)

    def test_median_amount_calculation(self):
        self.add_previous_transaction(
            "HISTORY-012", 2, amount=1000
        )

        self.add_previous_transaction(
            "HISTORY-013", 3, amount=3000
        )

        self.add_previous_transaction(
            "HISTORY-014", 4, amount=50000
        )

        result = self.analyse()

        self.assertEqual(result["median_amount_30d"], 3000)

    def test_existing_location_detection(self):
        self.add_previous_transaction(
            "HISTORY-015",
            2,
            location="Ravulapalem"
        )

        result = self.analyse()

        self.assertFalse(result["is_new_location"])

    def test_unfamiliar_location_detection(self):
        self.add_previous_transaction(
            "HISTORY-016",
            2,
            location="Ravulapalem"
        )

        self.incoming_transaction.location = "Vijayawada"

        result = self.analyse()

        self.assertTrue(result["is_new_location"])

    def test_location_detection_ignores_case_and_whitespace(self):
        self.add_previous_transaction(
            "HISTORY-017",
            2,
            location="Ravulapalem"
        )

        self.incoming_transaction.location = "  RAVULAPALEM  "

        result = self.analyse()

        self.assertFalse(result["is_new_location"])


if __name__ == "__main__":
    unittest.main()
