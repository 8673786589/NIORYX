
from sqlalchemy import Column, String, Integer, DateTime, Index

from database.connection import base


class LoginAttempt(base):
    __tablename__ = "login_attempts"

    attempt_id = Column(String(36), primary_key=True)

    key_hash = Column(String(64), nullable=False, unique=True)

    window_started_at = Column(DateTime(timezone=True), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)

    blocked_until = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        Index("ix_login_attempts_blocked_until", "blocked_until"),
    )
