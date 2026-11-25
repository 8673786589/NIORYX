
from sqlalchemy.orm import Session

from models.fraud_detection_audit import FraudDetectionAudit


def save_fraud_detection_audit(
    db: Session,
    current_user,
    result: dict,
):
    audit = FraudDetectionAudit(
        transaction_id=result["transaction_id"],
        user_id=current_user.user_id,
        risk_score=result["risk_score"],
        risk_level=result["risk_level"],
        reasons=result.get("reasons", []),
        risk_factors=result.get("risk_factors", []),
        engine_version=result["engine_version"],
        analyzed_at=result["analyzed_at"],
    )

    try:
        db.add(audit)
        db.commit()
        db.refresh(audit)

        return audit

    except Exception:
        db.rollback()
        raise


def get_fraud_detection_audits(
    db: Session,
    current_user,
    transaction_id: str | None = None,
    limit: int = 50,
):
    if limit < 1 or limit > 200:
        raise ValueError("Limit must be between 1 and 200.")

    query = db.query(FraudDetectionAudit)

    if str(current_user.role).lower() != "admin":
        query = query.filter(
            FraudDetectionAudit.user_id == current_user.user_id
        )

    if transaction_id:
        query = query.filter(
            FraudDetectionAudit.transaction_id == transaction_id
        )

    return (
        query.order_by(
            FraudDetectionAudit.analyzed_at.desc()
        )
        .limit(limit)
        .all()
    )
