
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Integer,
    String,
)

from database.connection import base


class User(base):
    __tablename__ = "users"

    # Unique identifier for each registered user.
    user_id = Column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid4()),
    )

    # Email must be unique across all registered accounts.
    email = Column(
        String(320),
        unique=True,
        index=True,
        nullable=False,
    )

    # Store only the Argon2 password hash, never plain passwords.
    password_hash = Column(
        String(255),
        nullable=False,
    )

    # New accounts receive the least-privileged role by default.
    role = Column(
        String(30),
        default="analyst",
        nullable=False,
    )

    # Disabled accounts must not be allowed to authenticate.
    is_active = Column(
        Boolean,
        default=True,
        nullable=False,
    )

    # Whether the account owner has verified their email address.
    email_verified = Column(
        Boolean,
        default=False,
        nullable=False,
    )

    # Record when email verification was completed.
    email_verified_at = Column(
        DateTime(timezone=True),
        nullable=True,
    )

    # Increment to invalidate access tokens issued with older versions.
    token_version = Column(
        Integer,
        default=0,
        nullable=False,
    )

    # Record when the account was created.
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
