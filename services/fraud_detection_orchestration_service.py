
from types import SimpleNamespace

from sqlalchemy.orm import Session

from models.transaction import Transaction
from models.user import User

from services.fraud_detection_service import calculate_risk_score


def screen_transaction(
    db: Session,
    current_user: User,
    transaction_id: str,
):
    if not transaction_id or not transaction_id.strip():
        raise ValueError("Transaction ID is required.")

    transaction = (
        db.query(Transaction)
        .filter(
            Transaction.transaction_id == transaction_id
        )
        .first()
    )

    if transaction is None:
        raise LookupError("Transaction not found.")

    # Enforce transaction ownership.
    if (
        str(current_user.role).lower() != "admin"
        and transaction.user_id != current_user.user_id
    ):
        raise PermissionError(
            "You do not have permission to screen this transaction."
        )

    # Convert database numeric values into a supported
    # numerical representation for the existing engine.
    scoring_transaction = SimpleNamespace(
        amount=float(transaction.amount)
    )

    result = calculate_risk_score(
        transaction=scoring_transaction
    )

    return {
        "transaction_id": transaction.transaction_id,
        **result,
        "disclaimer": (
            "Rule-based risk assessment, not a calibrated "
            "probability of fraud."
        ),
    }
