
import logging
from time import perf_counter

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from database.connection import engine


logger = logging.getLogger(__name__)


def check_database_health() -> dict:
    """
    Check whether the configured NIORYX database is reachable.
    """

    start_time = perf_counter()

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        response_time = round(
            (perf_counter() - start_time) * 1000,
            2
        )

        return {
            "status": "healthy",
            "database": engine.dialect.name,
            "connection": "connected",
            "response_time_ms": response_time
        }

    except SQLAlchemyError:
        logger.exception("NIORYX database health check failed")

        return {
            "status": "unhealthy",
            "database": engine.dialect.name,
            "connection": "disconnected",
            "response_time_ms": None
        }
