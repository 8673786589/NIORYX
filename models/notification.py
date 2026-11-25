
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    String,
    Text,
    Boolean,
)

from database.connection import Base


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(
        String(36),
        primary_key=True,
        index=True,
    )

    user_id = Column(
        String(100),
        ForeignKey("users.user_id"),
        nullable=False,
        index=True,
    )

    transaction_id = Column(
        String(100),
        nullable=True,
        index=True,
    )

    title = Column(
        String(200),
        nullable=False,
    )

    message = Column(
        Text,
        nullable=False,
    )

    level = Column(
        String(20),
        nullable=False,
        default="INFO",
        index=True,
    )

    is_read = Column(
        Boolean,
        nullable=False,
        default=False,
        index=True,
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
