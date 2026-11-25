
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from models.user import User
from models.transaction import Transaction

from services.fraud_detection_orchestration_service import (
    screen_transaction,
)

from services.fraud_detection_audit_service import (
    save_fraud_detection_audit,
)


def screen_and_record_transaction(
    db: Session,
    current_user: User,
    transaction_id: str,
):
    # Retrieve and screen the transaction.
    result = screen_transaction(
        db=db,
        current_user=current_user,
        transaction_id=transaction_id,
    )

    result["analyzed_at"] = datetime.now(timezone.utc)

    transaction = (
        db.query(Transaction)
        .filter(
            Transaction.transaction_id == transaction_id
        )
        .first()
    )

    if transaction is None:
        raise LookupError("Transaction not found.")

    # Persist the risk assessment on the transaction.
    transaction.risk_score = result["risk_score"]
    transaction.risk_level = result["risk_level"]
    transaction.risk_reasons = result["reasons"]
    transaction.risk_factors = result["risk_factors"]
    transaction.risk_engine_version = result["engine_version"]

    try:
        db.flush()

        # Save the audit record.
        audit = save_fraud_detection_audit(
            db=db,
            current_user=current_user,
            result=result,
        )

        result["audit_id"] = audit.audit_id

        return result

    except Exception:
        db.rollback()
        raise
