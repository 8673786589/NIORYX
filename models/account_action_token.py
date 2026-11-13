
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Index,
    String,
)

from database.connection import base


class AccountActionToken(base):
    """
    Stores hashed, single-use tokens for account security actions.

    Supported purposes:
    - email_verification
    - password_reset
    """

    __tablename__ = "account_action_tokens"

    token_id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    user_id = Column(
        String(36),
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    token_hash = Column(
        String(64),
        unique=True,
        nullable=False,
    )

    purpose = Column(
        String(30),
        nullable=False,
    )

    expires_at = Column(
        DateTime(timezone=True),
        nullable=False,
    )

    used_at = Column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        Index(
            "ix_account_action_tokens_user_purpose",
            "user_id",
            "purpose",
        ),
        Index(
            "ix_account_action_tokens_expires_at",
            "expires_at",
        ),
    )
