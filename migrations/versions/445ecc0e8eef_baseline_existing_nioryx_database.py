
"""Create the original NIORYX transactions table.

Revision ID: 445ecc0e8eef
Revises:
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# Revision identifiers
revision: str = "445ecc0e8eef"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create the original transactions table."""

    op.create_table(
        "transactions",

        sa.Column(
            "transaction_id",
            sa.String(),
            nullable=False
        ),

        sa.Column(
            "user_id",
            sa.String(),
            nullable=False
        ),

        sa.Column(
            "amount",
            sa.Float(),
            nullable=False
        ),

        sa.Column(
            "currency",
            sa.String(),
            nullable=False
        ),

        sa.Column(
            "merchant",
            sa.String(),
            nullable=False
        ),

        sa.Column(
            "location",
            sa.String(),
            nullable=False
        ),

        sa.Column(
            "timestamp",
            sa.DateTime(timezone=True),
            nullable=False
        ),

        sa.PrimaryKeyConstraint("transaction_id")
    )

    op.create_index(
        "ix_transactions_transaction_id",
        "transactions",
        ["transaction_id"],
        unique=False
    )

    op.create_index(
        "ix_transactions_user_id",
        "transactions",
        ["user_id"],
        unique=False
    )


def downgrade() -> None:
    """Remove the original transactions table."""

    op.drop_index(
        "ix_transactions_user_id",
        table_name="transactions"
    )

    op.drop_index(
        "ix_transactions_transaction_id",
        table_name="transactions"
    )

    op.drop_table("transactions")
