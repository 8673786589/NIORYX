
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel


class DashboardSummaryResponse(BaseModel):
    total_transactions: int
    total_amount: Decimal
    average_transaction_amount: Decimal

    high_risk_transactions: int
    medium_risk_transactions: int
    low_risk_transactions: int

    fraud_rate: float
    generated_at: datetime


class DashboardTrendItem(BaseModel):
    date: str
    transaction_count: int
    total_amount: Decimal
    high_risk_count: int


class DashboardTrendResponse(BaseModel):
    period: str
    data: list[DashboardTrendItem]


class DashboardRiskDistribution(BaseModel):
    high: int
    medium: int
    low: int
    total: int
