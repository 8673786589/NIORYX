
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)

from database.connection import Base


class Evidence(Base):
    __tablename__ = "evidence"

    evidence_id = Column(
        String(36),
        primary_key=True,
        index=True,
    )

    investigation_id = Column(
        String(36),
        ForeignKey(
            "investigations.investigation_id",
            ondelete="CASCADE",
        ),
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

    evidence_type = Column(
        String(30),
        nullable=False,
    )

    file_name = Column(
        String(255),
        nullable=False,
    )

    stored_file_name = Column(
        String(255),
        nullable=False,
        unique=True,
    )

    file_path = Column(
        String(1000),
        nullable=False,
    )

    file_size = Column(
        Integer,
        nullable=False,
    )

    content_type = Column(
        String(150),
        nullable=False,
    )

    uploaded_by = Column(
        String(100),
        ForeignKey("users.user_id"),
        nullable=False,
    )

    uploaded_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    checksum = Column(
        String(64),
        nullable=False,
        index=True,
    )
