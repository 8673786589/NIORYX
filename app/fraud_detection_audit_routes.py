
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.fraud_detection_audit_schemas import (
    FraudDetectionAuditResponse,
    FraudDetectionAuditListResponse,
)

from services.fraud_detection_audit_service import (
    get_fraud_detection_audits,
)


router = APIRouter(
    prefix="/api/v1/fraud-detection/audits",
    tags=["Fraud Detection Audits"],
)


@router.get(
    "",
    response_model=FraudDetectionAuditListResponse,
)
def list_fraud_detection_audits(
    transaction_id: str | None = Query(None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        audits = get_fraud_detection_audits(
            db=db,
            current_user=current_user,
            transaction_id=transaction_id,
            limit=limit,
        )

        return {
            "total": len(audits),
            "audits": audits,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


@router.get(
    "/{audit_id}",
    response_model=FraudDetectionAuditResponse,
)
def get_fraud_detection_audit(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from models.fraud_detection_audit import FraudDetectionAudit

    query = db.query(FraudDetectionAudit).filter(
        FraudDetectionAudit.audit_id == audit_id
    )

    if str(current_user.role).lower() != "admin":
        query = query.filter(
            FraudDetectionAudit.user_id == current_user.user_id
        )

    audit = query.first()

    if audit is None:
        raise HTTPException(
            status_code=404,
            detail="Fraud detection audit record not found.",
        )

    return audit
