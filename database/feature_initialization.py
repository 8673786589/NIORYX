
import logging

from database.connection import Base, engine

# Import all models before creating tables.
from models.feature_models import (
    User,
    Transaction,
    Investigation,
    Evidence,
    Notification,
    FraudSignal,
    FraudDetectionAudit,
)


logger = logging.getLogger("nioryx.database")


def initialize_feature_tables():
    """
    Initialize registered NIORYX database models.

    Existing tables are preserved.
    SQLAlchemy create_all creates missing tables;
    it does not migrate existing table structures.
    """

    try:
        Base.metadata.create_all(bind=engine)

        logger.info(
            "NIORYX feature database tables initialized."
        )

    except Exception:
        logger.exception(
            "NIORYX feature database initialization failed."
        )
        raise
