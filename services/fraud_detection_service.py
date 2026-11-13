
from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True)
class RiskScoringConfig:
    """Central configuration for NIORYX risk scoring."""

    very_high_amount_threshold: float = 100_000
    high_amount_threshold: float = 50_000

    very_high_amount_weight: int = 25
    high_amount_weight: int = 15

    high_frequency_threshold: int = 5
    high_frequency_weight: int = 30

    unusual_spending_multiplier: float = 3.0
    unusual_spending_weight: int = 25

    new_merchant_weight: int = 10

    new_location_weight: int = 10
    minimum_history_for_location: int = 5

    location_mismatch_weight: int = 20

    medium_risk_threshold: int = 25
    high_risk_threshold: int = 50
    critical_risk_threshold: int = 75

    maximum_score: int = 100


DEFAULT_RISK_CONFIG = RiskScoringConfig()

RISK_ENGINE_VERSION = "3.0.0"


def _validate_number(name, value, allow_none=False):
    """Validate numerical inputs."""

    if value is None and allow_none:
        return

    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a valid number.")

    if not isfinite(value):
        raise ValueError(f"{name} must be finite.")

    if value < 0:
        raise ValueError(f"{name} cannot be negative.")


def _get_risk_level(score, config):
    """Classify the calculated risk score."""

    if score >= config.critical_risk_threshold:
        return "CRITICAL"

    if score >= config.high_risk_threshold:
        return "HIGH"

    if score >= config.medium_risk_threshold:
        return "MEDIUM"

    return "LOW"


def calculate_risk_score(
    transaction,
    recent_transaction_count=0,
    average_amount=None,
    is_new_merchant=False,
    location_mismatch=False,
    config=DEFAULT_RISK_CONFIG,
    median_amount=None,
    is_new_location=False,
    historical_transaction_count=0
):
    """
    Calculate an explainable rule-based risk assessment.

    Existing arguments and response fields remain supported.

    Scores are risk indicators, not calibrated fraud probabilities.
    """

    if not isinstance(config, RiskScoringConfig):
        raise ValueError("config must be a RiskScoringConfig instance.")

    amount = transaction.amount

    _validate_number("transaction.amount", amount)
    _validate_number(
        "recent_transaction_count",
        recent_transaction_count
    )
    _validate_number(
        "average_amount",
        average_amount,
        allow_none=True
    )
    _validate_number(
        "median_amount",
        median_amount,
        allow_none=True
    )
    _validate_number(
        "historical_transaction_count",
        historical_transaction_count
    )

    if amount <= 0:
        raise ValueError("transaction.amount must be greater than zero.")

    if not isinstance(is_new_merchant, bool):
        raise ValueError("is_new_merchant must be a boolean.")

    if not isinstance(is_new_location, bool):
        raise ValueError("is_new_location must be a boolean.")

    if not isinstance(location_mismatch, bool):
        raise ValueError("location_mismatch must be a boolean.")

    score = 0
    reasons = []
    risk_factors = []

    def add_factor(factor, weight, reason):
        nonlocal score

        score += weight
        reasons.append(reason)

        risk_factors.append({
            "factor": factor,
            "weight": weight,
            "reason": reason
        })

    # Rule 1: Transaction amount.
    if amount >= config.very_high_amount_threshold:
        add_factor(
            "transaction_amount",
            config.very_high_amount_weight,
            "Very high transaction amount"
        )

    elif amount >= config.high_amount_threshold:
        add_factor(
            "transaction_amount",
            config.high_amount_weight,
            "High transaction amount"
        )

    # Rule 2: Transaction frequency.
    if recent_transaction_count >= config.high_frequency_threshold:
        add_factor(
            "transaction_frequency",
            config.high_frequency_weight,
            "High transaction frequency"
        )

    # Rule 3: Historical spending anomaly.
    # Prefer median because it is less affected by extreme values.
    spending_baseline = (
        median_amount
        if median_amount is not None
        else average_amount
    )

    if spending_baseline is not None and spending_baseline > 0:
        if amount >= spending_baseline * config.unusual_spending_multiplier:
            add_factor(
                "spending_anomaly",
                config.unusual_spending_weight,
                "Amount is much higher than historical baseline"
            )

    # Rule 4: First-time merchant.
    if is_new_merchant:
        add_factor(
            "merchant_familiarity",
            config.new_merchant_weight,
            "First transaction with this merchant"
        )

    # Rule 5: Unfamiliar location.
    if (
        is_new_location
        and historical_transaction_count
        >= config.minimum_history_for_location
    ):
        add_factor(
            "location_familiarity",
            config.new_location_weight,
            "Transaction location is unfamiliar to this customer"
        )

    # Rule 6: Explicit location mismatch.
    if location_mismatch:
        add_factor(
            "location_anomaly",
            config.location_mismatch_weight,
            "Unusual transaction location"
        )

    score = min(score, config.maximum_score)

    return {
        "risk_score": score,
        "risk_level": _get_risk_level(score, config),
        "reasons": reasons,
        "risk_factors": risk_factors,
        "engine_version": RISK_ENGINE_VERSION
    }
