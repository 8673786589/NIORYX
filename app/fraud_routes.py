
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.fraud_schemas import (
    FraudAnalysisRequest,
    FraudAnalysisResponse,
)

from services.fraud_service import analyze_transaction


router = APIRouter(
    prefix="/api/v1/fraud",
    tags=["Fraud Intelligence"],
)


@router.post(
    "/analyze",
    response_model=FraudAnalysisResponse,
)
def analyze_fraud(
    request: FraudAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return analyze_transaction(
            db=db,
            current_user=current_user,
            transaction_id=request.transaction_id,
        )

    except LookupError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error),
        )

    except PermissionError as error:
        raise HTTPException(
            status_code=403,
            detail=str(error),
        )
