
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


EvidenceType = Literal[
    "TRANSACTION_RECORD",
    "DOCUMENT",
    "IMAGE",
    "VIDEO",
    "OTHER",
]


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    evidence_id: str
    investigation_id: str
    title: str
    description: str
    evidence_type: EvidenceType
    file_name: str
    file_size: int
    content_type: str
    uploaded_by: str
    uploaded_at: datetime
    checksum: str | None


class EvidenceMetadata(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    evidence_type: EvidenceType
