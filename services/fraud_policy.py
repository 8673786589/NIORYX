
from decimal import Decimal
from typing import Optional

from services.fraud_detection_engine import FraudDetectionPolicy


def create_fraud_policy(
    high_value_threshold: Optional[Decimal] = None,
    restricted_hours: tuple[int, ...] = (),
) -> FraudDetectionPolicy:
    """
    Build a fraud screening policy.

    Thresholds and restricted hours must be selected
    according to validated business requirements.
    """

    return FraudDetectionPolicy(
        high_value_threshold=high_value_threshold,
        restricted_hours=restricted_hours,

        missing_location_weight=10,
        missing_merchant_weight=10,
        invalid_amount_weight=25,
        high_value_weight=30,
        restricted_hour_weight=20,
    )


# No high-value threshold or restricted hours are
# enabled until they are explicitly configured.
DEFAULT_FRAUD_POLICY = create_fraud_policy()
