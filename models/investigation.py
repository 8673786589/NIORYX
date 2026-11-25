
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    String,
    Text,
    Enum,
)
from sqlalchemy.orm import relationship

# This model will use the same SQLAlchemy Base
# as the existing Transaction model.
from database.connection import Base


class Investigation(Base):
    __tablename__ = "investigations"

    investigation_id = Column(
        String(36),
        primary_key=True,
        index=True,
    )

    transaction_id = Column(
        String(100),
        nullable=False,
        index=True,
    )

    title = Column(
        String(200),
        nullable=False,
    )

    description = Column(
        Text,
        nullable=False,
        default="",
    )

    status = Column(
        String(30),
        nullable=False,
        default="OPEN",
        index=True,
    )

    priority = Column(
        String(20),
        nullable=False,
        default="MEDIUM",
        index=True,
    )

    assigned_to = Column(
        String(100),
        ForeignKey("users.user_id"),
        nullable=True,
    )

    created_by = Column(
        String(100),
        ForeignKey("users.user_id"),
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
