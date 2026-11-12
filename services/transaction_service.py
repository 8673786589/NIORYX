
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from models.transaction import Transaction
from app.schemas import TransactionCreate

from services.fraud_detection_service import calculate_risk_score
from services.transaction_intelligence_service import (
    get_transaction_intelligence
)


def create_transaction(
    db: Session,
    transaction_data: TransactionCreate
):
    new_transaction = Transaction(
        **transaction_data.model_dump()
    )

    # Step 1: Analyse the user's historical behaviour.
    intelligence = get_transaction_intelligence(
        db,
        new_transaction
    )

    # Step 2: Calculate the initial risk assessment
    # using actual historical indicators.
    risk_assessment = calculate_risk_score(
        transaction=new_transaction,
        recent_transaction_count=intelligence[
            "transactions_24h"
        ],
        average_amount=intelligence[
            "average_amount_30d"
        ],
        is_new_merchant=intelligence[
            "is_new_merchant"
        ],
        location_mismatch=False
    )

    # Step 3: Attach the assessment to the transaction.
    new_transaction.risk_score = risk_assessment["risk_score"]
    new_transaction.risk_level = risk_assessment["risk_level"]
    new_transaction.risk_reasons = risk_assessment["reasons"]

    # Step 4: Save transaction and assessment together.
    try:
        db.add(new_transaction)
        db.commit()
        db.refresh(new_transaction)

        return new_transaction

    except IntegrityError:
        db.rollback()
        raise ValueError(
            "A transaction with this ID already exists."
        ) from None

    except Exception:
        db.rollback()
        raise
