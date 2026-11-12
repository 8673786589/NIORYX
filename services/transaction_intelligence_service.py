
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from models.transaction import Transaction


def get_transaction_intelligence(
    db: Session,
    transaction: Transaction
):
    """
    Analyse a user's previous transactions.

    Spending and velocity use 24-hour, 7-day and
    30-day windows.

    Merchant recognition uses all available history.

    The incoming transaction is excluded from history.
    """

    reference_time = transaction.timestamp

    if reference_time.tzinfo is None:
        reference_time = reference_time.replace(
            tzinfo=timezone.utc
        )

    reference_time = reference_time.astimezone(timezone.utc)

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

        previous_time = previous.timestamp

        if previous_time.tzinfo is None:
            previous_time = previous_time.replace(
                tzinfo=timezone.utc
            )

        previous_time = previous_time.astimezone(timezone.utc)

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

    average_amount_30d = (
        spending_30d / len(transactions_30d)
        if transactions_30d
        else None
    )

    # Merchant recognition uses the user's entire
    # available previous transaction history.
    known_merchants = {
        item.merchant.casefold()
        for item in historical_transactions
    }

    is_new_merchant = (
        transaction.merchant.casefold()
        not in known_merchants
    )

    return {
        "transactions_24h": len(transactions_24h),
        "transactions_7d": len(transactions_7d),
        "transactions_30d": len(transactions_30d),
        "spending_24h": spending_24h,
        "spending_7d": spending_7d,
        "spending_30d": spending_30d,
        "average_amount_30d": average_amount_30d,
        "is_new_merchant": is_new_merchant
    }
