
from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class TransactionReportFilters(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    risk_level: Optional[str] = None
    user_id: Optional[str] = None


class TransactionReportItem(BaseModel):
    transaction_id: str
    merchant: Optional[str] = None
    amount: Decimal
    location: Optional[str] = None
    timestamp: datetime
    risk_score: Optional[float] = None
    risk_level: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class TransactionReportSummary(BaseModel):
    total_transactions: int
    total_amount: Decimal
    average_transaction_amount: Decimal
    high_risk_transactions: int
    medium_risk_transactions: int
    low_risk_transactions: int


class TransactionReportResponse(BaseModel):
    generated_at: datetime
    filters: TransactionReportFilters
    summary: TransactionReportSummary
    transactions: list[TransactionReportItem]
