
import os
import sys

from dotenv import load_dotenv
from sqlalchemy import create_engine, text


def migrate_transactions():
    """Safely transfer NIORYX transactions from SQLite to PostgreSQL."""

    load_dotenv(override=True)

    sqlite_engine = create_engine("sqlite:///./nioryx.db")
    postgres_url = os.getenv("DATABASE_URL")

    if not postgres_url:
        raise RuntimeError("DATABASE_URL is missing from .env")

    postgres_engine = create_engine(postgres_url)

    try:
        # Read source records without modifying SQLite.
        with sqlite_engine.connect() as source:
            transactions = source.execute(
                text("""
                    SELECT
                        transaction_id,
                        user_id,
                        amount,
                        currency,
                        merchant,
                        location,
                        timestamp,
                        risk_score,
                        risk_level,
                        risk_reasons
                    FROM transactions
                    ORDER BY transaction_id
                """)
            ).mappings().all()

        source_ids = {
            record["transaction_id"] for record in transactions
        }

        print(f"SQLite records found: {len(transactions)}")

        if not transactions:
            raise RuntimeError("SQLite contains no transactions.")

        # Insert everything in one PostgreSQL transaction.
        with postgres_engine.begin() as destination:

            existing_count = destination.execute(
                text("SELECT COUNT(*) FROM transactions")
            ).scalar_one()

            if existing_count != 0:
                raise RuntimeError(
                    "PostgreSQL is not empty. Migration cancelled."
                )

            destination.execute(
                text("""
                    INSERT INTO transactions (
                        transaction_id,
                        user_id,
                        amount,
                        currency,
                        merchant,
                        location,
                        timestamp,
                        risk_score,
                        risk_level,
                        risk_reasons
                    )
                    VALUES (
                        :transaction_id,
                        :user_id,
                        :amount,
                        :currency,
                        :merchant,
                        :location,
                        :timestamp,
                        :risk_score,
                        :risk_level,
                        CAST(:risk_reasons AS JSON)
                    )
                """),
                [dict(record) for record in transactions]
            )

            final_count = destination.execute(
                text("SELECT COUNT(*) FROM transactions")
            ).scalar_one()

            destination_ids = set(
                destination.execute(
                    text("SELECT transaction_id FROM transactions")
                ).scalars().all()
            )

            if final_count != len(transactions):
                raise RuntimeError(
                    f"Count mismatch: expected {len(transactions)}, "
                    f"found {final_count}"
                )

            if destination_ids != source_ids:
                raise RuntimeError(
                    "Transaction ID verification failed."
                )

        print("Transaction migration completed successfully!")
        print(f"SQLite records: {len(transactions)}")
        print(f"PostgreSQL records: {final_count}")
        print("Transaction IDs: verified")

    finally:
        sqlite_engine.dispose()
        postgres_engine.dispose()


if __name__ == "__main__":
    try:
        migrate_transactions()
    except Exception as error:
        print(f"Migration failed: {error}")
        sys.exit(1)
