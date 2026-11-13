
from datetime import timedelta, timezone
from statistics import median

from sqlalchemy.orm import Session

from models.transaction import Transaction


def _normalise_timestamp(value):
    """Normalise timestamps to UTC for consistent comparisons."""

    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def _normalise_text(value):
    """Normalise merchant and location names for comparison."""

    return value.strip().casefold()


def get_transaction_intelligence(
    db: Session,
    transaction: Transaction
):
    """
    Analyse a user's previous transactions.

    Spending and velocity use 24-hour, 7-day and
    30-day windows.

    Merchant and location recognition use all available history.

    The incoming transaction is excluded from historical analysis.
    """

    reference_time = _normalise_timestamp(transaction.timestamp)

    cutoff_24h = reference_time - timedelta(hours=24)
    cutoff_7d = reference_time - timedelta(days=7)
    cutoff_30d = reference_time - timedelta(days=30)

    historical_transactions = (
        db.query(Transaction)
        .filter(
            Transaction.user_id == transaction.user_id,
            Transaction.currency == transaction.currency,
            Transaction.timestamp < transaction.timestamp
        )
        .all()
    )

    transactions_24h = []
    transactions_7d = []
    transactions_30d = []

    for previous in historical_transactions:
        previous_time = _normalise_timestamp(previous.timestamp)

        if previous_time >= cutoff_30d:
            transactions_30d.append(previous)

        if previous_time >= cutoff_7d:
            transactions_7d.append(previous)

        if previous_time >= cutoff_24h:
            transactions_24h.append(previous)

    spending_24h = sum(
        item.amount for item in transactions_24h
    )

    spending_7d = sum(
        item.amount for item in transactions_7d
    )

    spending_30d = sum(
        item.amount for item in transactions_30d
    )

    amounts_30d = [
        item.amount for item in transactions_30d
    ]

    average_amount_30d = (
        spending_30d / len(amounts_30d)
        if amounts_30d
        else None
    )

    median_amount_30d = (
        median(amounts_30d)
        if amounts_30d
        else None
    )

    known_merchants = {
        _normalise_text(item.merchant)
        for item in historical_transactions
    }

    known_locations = {
        _normalise_text(item.location)
        for item in historical_transactions
    }

    incoming_merchant = _normalise_text(transaction.merchant)
    incoming_location = _normalise_text(transaction.location)

    is_new_merchant = (
        incoming_merchant not in known_merchants
    )

    is_new_location = (
        bool(historical_transactions)
        and incoming_location not in known_locations
    )

    return {
        "historical_transaction_count": len(
            historical_transactions
        ),
        "transactions_24h": len(transactions_24h),
        "transactions_7d": len(transactions_7d),
        "transactions_30d": len(transactions_30d),
        "spending_24h": spending_24h,
        "spending_7d": spending_7d,
        "spending_30d": spending_30d,
        "average_amount_30d": average_amount_30d,
        "median_amount_30d": median_amount_30d,
        "is_new_merchant": is_new_merchant,
        "is_new_location": is_new_location
    }
