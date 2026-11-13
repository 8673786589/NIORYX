
"""Add email verification and account security

Revision ID: 037f1ff488b7
Revises: f18023070329
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "037f1ff488b7"
down_revision: Union[str, Sequence[str], None] = "f18023070329"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema safely while preserving existing accounts."""

    # Create the account-action token table.
    op.create_table(
        "account_action_tokens",
        sa.Column("token_id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("purpose", sa.String(length=30), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.user_id"],
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("token_id"),
        sa.UniqueConstraint("token_hash"),
    )

    op.create_index(
        "ix_account_action_tokens_expires_at",
        "account_action_tokens",
        ["expires_at"],
        unique=False,
    )

    op.create_index(
        op.f("ix_account_action_tokens_user_id"),
        "account_action_tokens",
        ["user_id"],
        unique=False,
    )

    op.create_index(
        "ix_account_action_tokens_user_purpose",
        "account_action_tokens",
        ["user_id", "purpose"],
        unique=False,
    )

    # Add a temporary database default so existing users receive
    # email_verified=False without losing their existing account data.
    op.add_column(
        "users",
        sa.Column(
            "email_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )

    # Existing accounts remain unverified until actual verification.
    op.alter_column(
        "users",
        "email_verified",
        existing_type=sa.Boolean(),
        server_default=None,
    )

    op.add_column(
        "users",
        sa.Column(
            "email_verified_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
    )

    # Existing users receive token_version=0.
    op.add_column(
        "users",
        sa.Column(
            "token_version",
            sa.Integer(),
            nullable=False,
            server_default=sa.text("0"),
        ),
    )

    # Remove the temporary default. Application code will explicitly
    # manage token_version for newly created accounts.
    op.alter_column(
        "users",
        "token_version",
        existing_type=sa.Integer(),
        server_default=None,
    )


def downgrade() -> None:
    """Reverse this migration."""

    op.drop_index(
        "ix_account_action_tokens_user_purpose",
        table_name="account_action_tokens",
    )

    op.drop_index(
        op.f("ix_account_action_tokens_user_id"),
        table_name="account_action_tokens",
    )

    op.drop_index(
        "ix_account_action_tokens_expires_at",
        table_name="account_action_tokens",
    )

    op.drop_table("account_action_tokens")

    op.drop_column("users", "token_version")
    op.drop_column("users", "email_verified_at")
    op.drop_column("users", "email_verified")
