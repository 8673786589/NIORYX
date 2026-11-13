
from sqlalchemy import Column, String, Float, DateTime, Integer, JSON
from datetime import datetime, timezone

from database.connection import base


class Transaction(base):
    __tablename__ = "transactions"

    transaction_id = Column(String, primary_key=True, index=True)
    user_id = Column(String, nullable=False, index=True)
    amount = Column(Float, nullable=False)
    currency = Column(String, default="INR", nullable=False)
    merchant = Column(String, nullable=False)
    location = Column(String, nullable=False)

    timestamp = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    # Fraud intelligence fields
    risk_score = Column(Integer, nullable=True)
    risk_level = Column(String(20), nullable=True)
    risk_reasons = Column(JSON, nullable=True)

    # Fraud assessment audit fields
    risk_factors = Column(JSON, nullable=True)
    risk_engine_version = Column(String(20), nullable=True)
