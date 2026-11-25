
import csv
import io
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.report_schemas import (
    TransactionReportFilters,
    TransactionReportResponse,
)
from services.report_service import generate_transaction_report


router = APIRouter(
    prefix="/api/v1/reports",
    tags=["Reports"],
)


def build_filters(
    start_date: Optional[datetime],
    end_date: Optional[datetime],
    risk_level: Optional[str],
    user_id: Optional[int],
) -> TransactionReportFilters:

    return TransactionReportFilters(
        start_date=start_date,
        end_date=end_date,
        risk_level=risk_level,
        user_id=user_id,
    )


@router.get(
    "/transactions",
    response_model=TransactionReportResponse,
)
def get_transaction_report(
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    risk_level: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    filters = build_filters(
        start_date,
        end_date,
        risk_level,
        user_id,
    )

    try:
        return generate_transaction_report(
            db=db,
            current_user=current_user,
            filters=filters,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


@router.get("/transactions/export")
def export_transaction_report(
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    risk_level: Optional[str] = Query(None),
    user_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    filters = build_filters(
        start_date,
        end_date,
        risk_level,
        user_id,
    )

    try:
        report = generate_transaction_report(
            db=db,
            current_user=current_user,
            filters=filters,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Transaction ID",
        "Merchant",
        "Amount",
        "Location",
        "Timestamp",
        "Risk Score",
        "Risk Level",
    ])

    for transaction in report.transactions:
        writer.writerow([
            transaction.transaction_id,
            transaction.merchant or "",
            str(transaction.amount),
            transaction.location or "",
            transaction.timestamp.isoformat(),
            transaction.risk_score,
            transaction.risk_level,
        ])

    output.seek(0)

    filename = (
        f"nioryx_transaction_report_"
        f"{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    )

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            )
        },
    )
