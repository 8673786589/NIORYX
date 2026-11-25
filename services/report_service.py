
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from models.transaction import Transaction
from models.user import User
from app.report_schemas import (
    TransactionReportFilters,
    TransactionReportItem,
    TransactionReportSummary,
    TransactionReportResponse,
)


def generate_transaction_report(
    db: Session,
    current_user: User,
    filters: TransactionReportFilters,
) -> TransactionReportResponse:

    if filters.start_date and filters.end_date:
        if filters.start_date > filters.end_date:
            raise ValueError("Start date cannot be after end date.")

    query = db.query(Transaction)

    # Access control:
    # Administrators can report across users.
    # Other users can only report on their own transactions.
    if str(current_user.role).lower() != "admin":
        query = query.filter(
            Transaction.user_id == current_user.user_id
        )
    elif filters.user_id is not None:
        query = query.filter(
            Transaction.user_id == filters.user_id
        )

    # Date filters
    if filters.start_date:
        query = query.filter(
            Transaction.timestamp >= filters.start_date
        )

    if filters.end_date:
        query = query.filter(
            Transaction.timestamp <= filters.end_date
        )

    # Risk-level filter
    if filters.risk_level:
        query = query.filter(
            Transaction.risk_level == filters.risk_level.upper()
        )

    transactions = (
        query.order_by(Transaction.timestamp.desc()).all()
    )

    total_amount = Decimal("0")
    high_risk = 0
    medium_risk = 0
    low_risk = 0

    report_items = []

    for transaction in transactions:
        amount = Decimal(str(transaction.amount or 0))
        total_amount += amount

        risk_level = (
            str(transaction.risk_level).upper()
            if transaction.risk_level is not None
            else ""
        )

        if risk_level == "HIGH":
            high_risk += 1
        elif risk_level == "MEDIUM":
            medium_risk += 1
        elif risk_level == "LOW":
            low_risk += 1

        report_items.append(
            TransactionReportItem.model_validate(transaction)
        )

    total_transactions = len(transactions)

    average_amount = (
        total_amount / total_transactions
        if total_transactions > 0
        else Decimal("0")
    )

    summary = TransactionReportSummary(
        total_transactions=total_transactions,
        total_amount=total_amount,
        average_transaction_amount=average_amount,
        high_risk_transactions=high_risk,
        medium_risk_transactions=medium_risk,
        low_risk_transactions=low_risk,
    )

    return TransactionReportResponse(
        generated_at=datetime.now(timezone.utc),
        filters=filters,
        summary=summary,
        transactions=report_items,
    )
