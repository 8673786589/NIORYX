
from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Optional


ENGINE_VERSION = "1.0.0"


@dataclass
class FraudDetectionPolicy:
    """
    Configurable screening rules.

    Thresholds must be selected and validated using
    appropriate transaction data before production use.
    """

    high_value_threshold: Optional[Decimal] = None

    restricted_hours: tuple[int, ...] = ()

    missing_location_weight: int = 10
    missing_merchant_weight: int = 10
    invalid_amount_weight: int = 25
    high_value_weight: int = 30
    restricted_hour_weight: int = 20

    def __post_init__(self):
        if self.high_value_threshold is not None:
            self.high_value_threshold = Decimal(
                str(self.high_value_threshold)
            )

            if self.high_value_threshold <= 0:
                raise ValueError(
                    "High-value threshold must be greater than zero."
                )

        if any(hour < 0 or hour > 23 for hour in self.restricted_hours):
            raise ValueError(
                "Restricted hours must be between 0 and 23."
            )

        weights = [
            self.missing_location_weight,
            self.missing_merchant_weight,
            self.invalid_amount_weight,
            self.high_value_weight,
            self.restricted_hour_weight,
        ]

        if any(weight < 0 for weight in weights):
            raise ValueError("Rule weights cannot be negative.")


@dataclass
class FraudDetectionResult:
    transaction_id: str
    risk_score: int
    risk_level: str
    indicators: list[str] = field(default_factory=list)
    analyzed_at: datetime = field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    engine_version: str = ENGINE_VERSION
    disclaimer: str = (
        "This is a configurable rule-based risk screening result, "
        "not proof of fraud or a trained model probability."
    )

    def to_dict(self) -> dict[str, Any]:
        return {
            "transaction_id": self.transaction_id,
            "risk_score": self.risk_score,
            "risk_level": self.risk_level,
            "indicators": self.indicators,
            "analyzed_at": self.analyzed_at.isoformat(),
            "engine_version": self.engine_version,
            "disclaimer": self.disclaimer,
        }


def _to_decimal(value: Any) -> Optional[Decimal]:
    if value is None:
        return None

    try:
        return Decimal(str(value))
    except (InvalidOperation, ValueError, TypeError):
        return None


def _get_risk_level(score: int) -> str:
    if score >= 60:
        return "HIGH"

    if score >= 30:
        return "MEDIUM"

    return "LOW"


def evaluate_transaction(
    transaction: Any,
    policy: Optional[FraudDetectionPolicy] = None,
) -> FraudDetectionResult:
    """
    Evaluate a transaction using configurable screening rules.

    The function does not modify or persist the transaction.
    It only returns an explainable screening result.
    """

    if policy is None:
        policy = FraudDetectionPolicy()

    transaction_id = str(
        getattr(transaction, "transaction_id", "") or ""
    )

    if not transaction_id:
        raise ValueError(
            "Transaction must have a valid transaction_id."
        )

    score = 0
    indicators: list[str] = []

    # Rule 1: Check transaction amount.
    amount = _to_decimal(
        getattr(transaction, "amount", None)
    )

    if amount is None or amount <= 0:
        score += policy.invalid_amount_weight
        indicators.append(
            "Transaction amount is missing, invalid, or not positive."
        )

    elif (
        policy.high_value_threshold is not None
        and amount >= policy.high_value_threshold
    ):
        score += policy.high_value_weight
        indicators.append(
            "Transaction amount meets or exceeds the configured "
            "high-value threshold."
        )

    # Rule 2: Check merchant information.
    merchant = getattr(transaction, "merchant", None)

    if not merchant or not str(merchant).strip():
        score += policy.missing_merchant_weight
        indicators.append(
            "Merchant information is missing."
        )

    # Rule 3: Check location information.
    location = getattr(transaction, "location", None)

    if not location or not str(location).strip():
        score += policy.missing_location_weight
        indicators.append(
            "Transaction location information is missing."
        )

    # Rule 4: Check configured restricted transaction hours.
    timestamp = getattr(transaction, "timestamp", None)

    if timestamp is not None:
        if not isinstance(timestamp, datetime):
            indicators.append(
                "Transaction timestamp has an unsupported format."
            )
        elif timestamp.hour in policy.restricted_hours:
            score += policy.restricted_hour_weight
            indicators.append(
                "Transaction occurred during a configured "
                "restricted hour."
            )
    else:
        indicators.append(
            "Transaction timestamp is missing."
        )

    # Keep the screening score within the 0–100 range.
    score = min(max(score, 0), 100)

    return FraudDetectionResult(
        transaction_id=transaction_id,
        risk_score=score,
        risk_level=_get_risk_level(score),
        indicators=indicators,
    )
