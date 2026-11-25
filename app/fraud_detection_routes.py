
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.fraud_detection_schemas import FraudDetectionResponse
from services.fraud_detection_orchestration_service import (
    screen_transaction,
)


router = APIRouter(
    prefix="/api/v1/fraud-detection",
    tags=["Fraud Detection Engine"],
)


@router.post(
    "/screen/{transaction_id}",
    response_model=FraudDetectionResponse,
)
def screen_transaction_endpoint(
    transaction_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        result = screen_transaction(
            db=db,
            current_user=current_user,
            transaction_id=transaction_id,
        )

        result["analyzed_at"] = datetime.now(timezone.utc)

        return result

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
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
