
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class FraudAnalysisRequest(BaseModel):
    transaction_id: str


class FraudAnalysisResponse(BaseModel):
    transaction_id: str
    risk_score: float
    risk_level: str
    explanation: list[str]
    analyzed_at: datetime


class FraudSignalResponse(BaseModel):
    signal_id: str
    transaction_id: Optional[str] = None
    title: str
    description: str
    severity: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FraudSignalListResponse(BaseModel):
    total: int
    signals: list[FraudSignalResponse]
