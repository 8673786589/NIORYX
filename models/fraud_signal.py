
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    String,
    Text,
)

from database.connection import Base


class FraudSignal(Base):
    __tablename__ = "fraud_signals"

    signal_id = Column(
        String(36),
        primary_key=True,
        index=True,
    )

    transaction_id = Column(
        String(100),
        nullable=True,
        index=True,
    )

    user_id = Column(
        ForeignKey("users.user_id"),
        nullable=False,
        index=True,
    )

    title = Column(
        String(255),
        nullable=False,
    )

    description = Column(
        Text,
        nullable=False,
    )

    severity = Column(
        String(20),
        nullable=False,
        default="MEDIUM",
    )

    status = Column(
        String(30),
        nullable=False,
        default="OPEN",
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
