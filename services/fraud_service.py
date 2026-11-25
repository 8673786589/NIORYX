
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models.transaction import Transaction
from models.user import User


def analyze_transaction(
    db: Session,
    current_user: User,
    transaction_id: str,
):
    transaction = (
        db.query(Transaction)
        .filter(Transaction.transaction_id == transaction_id)
        .first()
    )

    if transaction is None:
        raise LookupError("Transaction not found.")

    # Analysts can only analyze their own transactions.
    if (
        str(current_user.role).lower() != "admin"
        and transaction.user_id != current_user.user_id
    ):
        raise PermissionError(
            "You do not have permission to analyze this transaction."
        )

    risk_score = float(transaction.risk_score or 0)
    risk_level = str(transaction.risk_level or "UNKNOWN").upper()

    explanation = []

    if risk_level == "HIGH":
        explanation.append(
            "The stored transaction risk classification is HIGH."
        )
    elif risk_level == "MEDIUM":
        explanation.append(
            "The stored transaction risk classification is MEDIUM."
        )
    elif risk_level == "LOW":
        explanation.append(
            "The stored transaction risk classification is LOW."
        )
    else:
        explanation.append(
            "No recognized risk classification is stored for this transaction."
        )

    if transaction.amount is not None:
        explanation.append(
            f"Transaction amount: {transaction.amount}."
        )

    if transaction.location:
        explanation.append(
            f"Recorded transaction location: {transaction.location}."
        )

    if transaction.timestamp:
        explanation.append(
            f"Recorded transaction time: {transaction.timestamp.isoformat()}."
        )

    explanation.append(
        "This analysis reports the existing stored risk score and "
        "classification. It does not independently verify fraud."
    )

    return {
        "transaction_id": transaction.transaction_id,
        "risk_score": risk_score,
        "risk_level": risk_level,
        "explanation": explanation,
        "analyzed_at": datetime.now(timezone.utc),
    }
