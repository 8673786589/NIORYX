
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.connection import get_db
from auth.dependencies import get_current_user
from models.user import User

from app.dashboard_schemas import (
    DashboardSummaryResponse,
    DashboardTrendResponse,
    DashboardRiskDistribution,
)

from services.dashboard_service import (
    get_dashboard_summary,
    get_dashboard_trends,
    get_dashboard_risk_distribution,
)


router = APIRouter(
    prefix="/api/v1/dashboard",
    tags=["Dashboard"],
)


@router.get(
    "/summary",
    response_model=DashboardSummaryResponse,
)
def dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_dashboard_summary(db, current_user)


@router.get(
    "/trends",
    response_model=DashboardTrendResponse,
)
def dashboard_trends(
    days: int = Query(default=7, ge=1, le=90),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_dashboard_trends(
            db=db,
            current_user=current_user,
            days=days,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )


@router.get(
    "/risk-distribution",
    response_model=DashboardRiskDistribution,
)
def dashboard_risk_distribution(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_dashboard_risk_distribution(db, current_user)
