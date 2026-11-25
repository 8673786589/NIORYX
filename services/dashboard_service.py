
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func
from sqlalchemy.orm import Session

from models.transaction import Transaction
from models.user import User


def get_scoped_transaction_query(
    db: Session,
    current_user: User,
):
    query = db.query(Transaction)

    if str(current_user.role).lower() != "admin":
        query = query.filter(
            Transaction.user_id == current_user.user_id
        )

    return query


def get_dashboard_summary(
    db: Session,
    current_user: User,
):
    query = get_scoped_transaction_query(db, current_user)

    total_transactions = query.count()

    total_amount = (
        query.with_entities(
            func.coalesce(func.sum(Transaction.amount), 0)
        ).scalar()
    )

    total_amount = Decimal(str(total_amount or 0))

    average_amount = (
        total_amount / total_transactions
        if total_transactions
        else Decimal("0")
    )

    high_risk = query.filter(
        func.upper(Transaction.risk_level) == "HIGH"
    ).count()

    medium_risk = query.filter(
        func.upper(Transaction.risk_level) == "MEDIUM"
    ).count()

    low_risk = query.filter(
        func.upper(Transaction.risk_level) == "LOW"
    ).count()

    fraud_rate = (
        (high_risk / total_transactions) * 100
        if total_transactions
        else 0.0
    )

    return {
        "total_transactions": total_transactions,
        "total_amount": total_amount,
        "average_transaction_amount": average_amount,
        "high_risk_transactions": high_risk,
        "medium_risk_transactions": medium_risk,
        "low_risk_transactions": low_risk,
        "fraud_rate": round(fraud_rate, 2),
        "generated_at": datetime.now(timezone.utc),
    }


def get_dashboard_trends(
    db: Session,
    current_user: User,
    days: int = 7,
):
    if days < 1 or days > 90:
        raise ValueError("Days must be between 1 and 90.")

    query = get_scoped_transaction_query(db, current_user)

    start_date = datetime.now(timezone.utc) - timedelta(days=days - 1)

    transactions = (
        query.filter(Transaction.timestamp >= start_date)
        .order_by(Transaction.timestamp.asc())
        .all()
    )

    daily_data = {}

    for offset in range(days):
        date = (start_date + timedelta(days=offset)).date().isoformat()

        daily_data[date] = {
            "date": date,
            "transaction_count": 0,
            "total_amount": Decimal("0"),
            "high_risk_count": 0,
        }

    for transaction in transactions:
        date = transaction.timestamp.date().isoformat()

        if date not in daily_data:
            continue

        daily_data[date]["transaction_count"] += 1

        daily_data[date]["total_amount"] += Decimal(
            str(transaction.amount or 0)
        )

        if str(transaction.risk_level).upper() == "HIGH":
            daily_data[date]["high_risk_count"] += 1

    return {
        "period": f"{days} days",
        "data": list(daily_data.values()),
    }


def get_dashboard_risk_distribution(
    db: Session,
    current_user: User,
):
    query = get_scoped_transaction_query(db, current_user)

    high = query.filter(
        func.upper(Transaction.risk_level) == "HIGH"
    ).count()

    medium = query.filter(
        func.upper(Transaction.risk_level) == "MEDIUM"
    ).count()

    low = query.filter(
        func.upper(Transaction.risk_level) == "LOW"
    ).count()

    return {
        "high": high,
        "medium": medium,
        "low": low,
        "total": high + medium + low,
    }
