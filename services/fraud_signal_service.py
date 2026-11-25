
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from models.fraud_signal import FraudSignal
from models.transaction import Transaction
from models.user import User


def create_fraud_signal(
    db: Session,
    current_user: User,
    title: str,
    description: str,
    severity: str,
    transaction_id: str | None = None,
):
    if severity.upper() not in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}:
        raise ValueError("Invalid fraud signal severity.")

    if transaction_id:
        transaction = (
            db.query(Transaction)
            .filter(Transaction.transaction_id == transaction_id)
            .first()
        )

        if transaction is None:
            raise LookupError("Transaction not found.")

        if (
            str(current_user.role).lower() != "admin"
            and transaction.user_id != current_user.user_id
        ):
            raise PermissionError(
                "You cannot create a signal for this transaction."
            )

    signal = FraudSignal(
        signal_id=str(uuid4()),
        transaction_id=transaction_id,
        user_id=current_user.user_id,
        title=title,
        description=description,
        severity=severity.upper(),
        status="OPEN",
        created_at=datetime.now(timezone.utc),
    )

    try:
        db.add(signal)
        db.commit()
        db.refresh(signal)
        return signal
    except Exception:
        db.rollback()
        raise


def get_fraud_signals(
    db: Session,
    current_user: User,
    status: str | None = None,
):
    query = db.query(FraudSignal)

    if str(current_user.role).lower() != "admin":
        query = query.filter(
            FraudSignal.user_id == current_user.user_id
        )

    if status:
        query = query.filter(
            FraudSignal.status == status.upper()
        )

    return (
        query.order_by(FraudSignal.created_at.desc())
        .all()
    )


def update_fraud_signal_status(
    db: Session,
    current_user: User,
    signal_id: str,
    status: str,
):
    allowed_statuses = {
        "OPEN",
        "INVESTIGATING",
        "RESOLVED",
        "DISMISSED",
    }

    normalized_status = status.upper()

    if normalized_status not in allowed_statuses:
        raise ValueError("Invalid fraud signal status.")

    signal = (
        db.query(FraudSignal)
        .filter(FraudSignal.signal_id == signal_id)
        .first()
    )

    if signal is None:
        raise LookupError("Fraud signal not found.")

    if (
        str(current_user.role).lower() != "admin"
        and signal.user_id != current_user.user_id
    ):
        raise PermissionError(
            "You do not have permission to update this signal."
        )

    signal.status = normalized_status

    try:
        db.commit()
        db.refresh(signal)
        return signal
    except Exception:
        db.rollback()
        raise
