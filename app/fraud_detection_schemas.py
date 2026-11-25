
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FraudRiskFactor(BaseModel):
    factor: str
    weight: int
    reason: str


class FraudDetectionResponse(BaseModel):
    transaction_id: str
    risk_score: int = Field(ge=0, le=100)
    risk_level: str
    reasons: list[str]
    risk_factors: list[FraudRiskFactor]
    engine_version: str
    disclaimer: str
    analyzed_at: datetime
    audit_id: str | None = None

    model_config = ConfigDict(extra="allow")
