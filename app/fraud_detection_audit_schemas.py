
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class FraudDetectionAuditResponse(BaseModel):
    audit_id: str
    transaction_id: str
    user_id: str
    risk_score: int = Field(ge=0, le=100)
    risk_level: str
    reasons: list[str]
    risk_factors: list[dict]
    engine_version: str
    analyzed_at: datetime

    model_config = ConfigDict(from_attributes=True)


class FraudDetectionAuditListResponse(BaseModel):
    total: int
    audits: list[FraudDetectionAuditResponse]
