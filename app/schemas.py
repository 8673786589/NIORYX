
from datetime import datetime, timezone
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class TransactionCreate(BaseModel):
    # Clients cannot provide or override transaction ownership.
    model_config = ConfigDict(extra="forbid")

    transaction_id: str = Field(min_length=1, max_length=100)
    amount: float = Field(gt=0)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    merchant: str = Field(min_length=1, max_length=150)
    location: str = Field(min_length=1, max_length=150)
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class TransactionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    transaction_id: str
    user_id: str
    amount: float
    currency: str
    merchant: str
    location: str
    timestamp: datetime

    # Fraud intelligence results
    risk_score: int | None = None
    risk_level: str | None = None
    risk_reasons: list[str] | None = None

    # Fraud assessment audit fields
    risk_factors: list[dict[str, Any]] | None = None
    risk_engine_version: str | None = None


class TransactionPaginatedResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100)
    total_transactions: int = Field(ge=0)
    total_pages: int = Field(ge=0)

    transactions: list[TransactionResponse]


# Standard error details used throughout the API.
class APIErrorDetail(BaseModel):
    code: str
    message: str
    details: list[dict[str, Any]] | None = None


# Standard error response envelope.
class APIErrorResponse(BaseModel):
    success: bool = False
    error: APIErrorDetail
