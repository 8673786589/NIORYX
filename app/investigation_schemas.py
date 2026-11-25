
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


InvestigationStatus = Literal[
    "OPEN",
    "IN_PROGRESS",
    "UNDER_REVIEW",
    "CLOSED",
]

InvestigationPriority = Literal[
    "LOW",
    "MEDIUM",
    "HIGH",
    "CRITICAL",
]


class InvestigationCreate(BaseModel):
    transaction_id: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    priority: InvestigationPriority = "MEDIUM"


class InvestigationUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    status: InvestigationStatus | None = None
    priority: InvestigationPriority | None = None
    assigned_to: str | None = Field(default=None, max_length=100)


class InvestigationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    investigation_id: str
    transaction_id: str
    title: str
    description: str
    status: InvestigationStatus
    priority: InvestigationPriority
    assigned_to: str | None
    created_by: str
    created_at: datetime
    updated_at: datetime
