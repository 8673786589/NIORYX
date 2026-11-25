
"""Add persistent authentication sessions and login attempts.

Revision ID: a81c2e90d741
Revises: 1e678466d928
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a81c2e90d741"
down_revision: Union[str, Sequence[str], None] = "1e678466d928"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create authentication session and login protection tables."""

    op.create_table(
        "auth_sessions",
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("jti", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("token_version", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.user_id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("session_id"),
    )

    op.create_index(
        "ix_auth_sessions_jti",
        "auth_sessions",
        ["jti"],
        unique=True,
    )

    op.create_index(
        "ix_auth_sessions_user_id",
        "auth_sessions",
        ["user_id"],
        unique=False,
    )

    op.create_index(
        "ix_auth_sessions_expires_at",
        "auth_sessions",
        ["expires_at"],
        unique=False,
    )

    op.create_index(
        "ix_auth_sessions_user_revoked",
        "auth_sessions",
        ["user_id", "revoked_at"],
        unique=False,
    )

    op.create_table(
        "login_attempts",
        sa.Column("attempt_id", sa.String(length=36), nullable=False),
        sa.Column("key_hash", sa.String(length=64), nullable=False),
        sa.Column("window_started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("attempts", sa.Integer(), nullable=False),
        sa.Column("blocked_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("attempt_id"),
    )

    op.create_index(
        "ix_login_attempts_key_hash",
        "login_attempts",
        ["key_hash"],
        unique=True,
    )

    op.create_index(
        "ix_login_attempts_blocked_until",
        "login_attempts",
        ["blocked_until"],
        unique=False,
    )


def downgrade() -> None:
    """Remove authentication session and login protection tables."""

    op.drop_index(
        "ix_login_attempts_blocked_until",
        table_name="login_attempts",
    )

    op.drop_index(
        "ix_login_attempts_key_hash",
        table_name="login_attempts",
    )

    op.drop_table("login_attempts")

    op.drop_index(
        "ix_auth_sessions_user_revoked",
        table_name="auth_sessions",
    )

    op.drop_index(
        "ix_auth_sessions_expires_at",
        table_name="auth_sessions",
    )

    op.drop_index(
        "ix_auth_sessions_user_id",
        table_name="auth_sessions",
    )

    op.drop_index(
        "ix_auth_sessions_jti",
        table_name="auth_sessions",
    )

    op.drop_table("auth_sessions")
