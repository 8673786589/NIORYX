
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
)

from database.connection import Base


class FraudDetectionAudit(Base):
    __tablename__ = "fraud_detection_audits"

    audit_id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    transaction_id = Column(
        String(100),
        nullable=False,
        index=True,
    )

    user_id = Column(
        ForeignKey("users.user_id"),
        nullable=False,
        index=True,
    )

    risk_score = Column(
        Integer,
        nullable=False,
    )

    risk_level = Column(
        String(20),
        nullable=False,
    )

    reasons = Column(
        JSON,
        nullable=False,
        default=list,
    )

    risk_factors = Column(
        JSON,
        nullable=False,
        default=list,
    )

    engine_version = Column(
        String(30),
        nullable=False,
    )

    analyzed_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
