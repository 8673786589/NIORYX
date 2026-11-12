
import unittest
from types import SimpleNamespace

from services.fraud_detection_service import calculate_risk_score


class TestFraudDetection(unittest.TestCase):

    def test_normal_transaction(self):
        transaction = SimpleNamespace(amount=500)

        result = calculate_risk_score(transaction)

        self.assertEqual(result["risk_score"], 0)
        self.assertEqual(result["risk_level"], "LOW")

    def test_very_high_transaction(self):
        transaction = SimpleNamespace(amount=120000)

        result = calculate_risk_score(transaction)

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "MEDIUM")

    def test_frequent_transactions(self):
        transaction = SimpleNamespace(amount=500)

        result = calculate_risk_score(
            transaction,
            recent_transaction_count=5
        )

        self.assertEqual(result["risk_score"], 30)

    def test_unusual_spending(self):
        transaction = SimpleNamespace(amount=4000)

        result = calculate_risk_score(
            transaction,
            average_amount=1000
        )

        self.assertEqual(result["risk_score"], 25)

    def test_new_merchant(self):
        transaction = SimpleNamespace(amount=500)

        result = calculate_risk_score(
            transaction,
            is_new_merchant=True
        )

        self.assertEqual(result["risk_score"], 10)

    def test_location_mismatch(self):
        transaction = SimpleNamespace(amount=500)

        result = calculate_risk_score(
            transaction,
            location_mismatch=True
        )

        self.assertEqual(result["risk_score"], 20)

    def test_combined_risk_is_capped_at_100(self):
        transaction = SimpleNamespace(amount=150000)

        result = calculate_risk_score(
            transaction,
            recent_transaction_count=5,
            average_amount=1000,
            is_new_merchant=True,
            location_mismatch=True
        )

        self.assertEqual(result["risk_score"], 100)
        self.assertEqual(result["risk_level"], "CRITICAL")
    
    def test_amount_exactly_50000(self):
        transaction = SimpleNamespace(amount=50000)

        result = calculate_risk_score(transaction)

        self.assertEqual(result["risk_score"], 15)
        self.assertEqual(result["risk_level"], "LOW")

    def test_amount_exactly_100000(self):
        transaction = SimpleNamespace(amount=100000)

        result = calculate_risk_score(transaction)

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "MEDIUM")

    def test_medium_risk_boundary_25(self):
        transaction = SimpleNamespace(amount=3000)

        result = calculate_risk_score(
            transaction,
            average_amount=1000
        )

        self.assertEqual(result["risk_score"], 25)
        self.assertEqual(result["risk_level"], "MEDIUM")

    def test_high_risk_boundary_50(self):
        transaction = SimpleNamespace(amount=500)

        result = calculate_risk_score(
            transaction,
            recent_transaction_count=5,
            location_mismatch=True
        )

        self.assertEqual(result["risk_score"], 50)
        self.assertEqual(result["risk_level"], "HIGH")

    def test_critical_risk_boundary_75(self):
        transaction = SimpleNamespace(amount=50000)

        result = calculate_risk_score(
            transaction,
            recent_transaction_count=5,
            is_new_merchant=True,
            location_mismatch=True
        )

        self.assertEqual(result["risk_score"], 75)
        self.assertEqual(result["risk_level"], "CRITICAL")


if __name__ == "__main__":
    unittest.main()
