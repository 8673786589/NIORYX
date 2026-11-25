
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


NotificationLevel = Literal[
    "INFO",
    "WARNING",
    "CRITICAL",
]


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    notification_id: str
    user_id: str
    transaction_id: str | None
    title: str
    message: str
    level: NotificationLevel
    is_read: bool
    created_at: datetime


class NotificationCreate(BaseModel):
    user_id: str = Field(min_length=1, max_length=100)
    transaction_id: str | None = None
    title: str = Field(min_length=1, max_length=200)
    message: str = Field(min_length=1, max_length=5000)
    level: NotificationLevel = "INFO"
