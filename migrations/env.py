
import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool
from dotenv import load_dotenv

from database.connection import base, DATABASE_URL

# Import all database models so Alembic can detect their tables.
from models.transaction import Transaction
from models.user import User
from models.account_action_token import AccountActionToken
from models.auth_session import AuthSession
from models.login_attempt import LoginAttempt


load_dotenv()

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)


# Register all NIORYX database models with Alembic.
target_metadata = base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        {"sqlalchemy.url": DATABASE_URL},
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
