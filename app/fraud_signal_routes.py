
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.fraud_schemas import (
    FraudSignalResponse,
    FraudSignalListResponse,
)

from services.fraud_signal_service import (
    create_fraud_signal,
    get_fraud_signals,
    update_fraud_signal_status,
)


router = APIRouter(
    prefix="/api/v1/fraud-signals",
    tags=["Fraud Signals"],
)


@router.get("", response_model=FraudSignalListResponse)
def list_fraud_signals(
    status: str | None = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    signals = get_fraud_signals(
        db=db,
        current_user=current_user,
        status=status,
    )

    return {
        "total": len(signals),
        "signals": signals,
    }


@router.post("", response_model=FraudSignalResponse)
def add_fraud_signal(
    title: str,
    description: str,
    severity: str,
    transaction_id: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return create_fraud_signal(
            db=db,
            current_user=current_user,
            title=title,
            description=description,
            severity=severity,
            transaction_id=transaction_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error))


@router.patch(
    "/{signal_id}/status",
    response_model=FraudSignalResponse,
)
def change_fraud_signal_status(
    signal_id: str,
    status: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return update_fraud_signal_status(
            db=db,
            current_user=current_user,
            signal_id=signal_id,
            status=status,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))
    except LookupError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error))
