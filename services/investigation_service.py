
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from models.investigation import Investigation
from models.transaction import Transaction
from models.user import User

from app.investigation_schemas import (
    InvestigationCreate,
    InvestigationUpdate,
)


def create_investigation(
    db: Session,
    data: InvestigationCreate,
    current_user: User,
) -> Investigation:
    transaction = (
        db.query(Transaction)
        .filter(
            Transaction.transaction_id == data.transaction_id
        )
        .first()
    )

    if transaction is None:
        raise ValueError("Transaction not found.")

    if (
        current_user.role != "admin"
        and transaction.user_id != current_user.user_id
    ):
        raise PermissionError(
            "You cannot investigate another user's transaction."
        )

    investigation = Investigation(
        investigation_id=str(uuid4()),
        transaction_id=data.transaction_id,
        title=data.title,
        description=data.description,
        priority=data.priority,
        status="OPEN",
        assigned_to=None,
        created_by=current_user.user_id,
    )

    try:
        db.add(investigation)
        db.commit()
        db.refresh(investigation)
        return investigation
    except Exception:
        db.rollback()
        raise


def get_investigations(
    db: Session,
    current_user: User,
) -> list[Investigation]:
    query = db.query(Investigation)

    if current_user.role != "admin":
        query = query.filter(
            Investigation.created_by == current_user.user_id
        )

    return (
        query
        .order_by(Investigation.created_at.desc())
        .all()
    )


def get_investigation_by_id(
    db: Session,
    investigation_id: str,
    current_user: User,
) -> Investigation | None:
    investigation = (
        db.query(Investigation)
        .filter(
            Investigation.investigation_id == investigation_id
        )
        .first()
    )

    if investigation is None:
        return None

    if (
        current_user.role != "admin"
        and investigation.created_by != current_user.user_id
    ):
        raise PermissionError(
            "You are not authorized to access this investigation."
        )

    return investigation


def update_investigation(
    db: Session,
    investigation_id: str,
    data: InvestigationUpdate,
    current_user: User,
) -> Investigation | None:
    investigation = get_investigation_by_id(
        db,
        investigation_id,
        current_user,
    )

    if investigation is None:
        return None

    updates = data.model_dump(exclude_unset=True)

    if (
        "assigned_to" in updates
        and current_user.role != "admin"
    ):
        raise PermissionError(
            "Only administrators can assign investigations."
        )

    if (
        "assigned_to" in updates
        and updates["assigned_to"] is not None
    ):
        assigned_user = (
            db.query(User)
            .filter(
                User.user_id == updates["assigned_to"],
                User.is_active.is_(True),
            )
            .first()
        )

        if assigned_user is None:
            raise ValueError("Assigned user was not found.")

    for field, value in updates.items():
        setattr(investigation, field, value)

    investigation.updated_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(investigation)
        return investigation
    except Exception:
        db.rollback()
        raise


def delete_investigation(
    db: Session,
    investigation_id: str,
    current_user: User,
) -> bool:
    investigation = get_investigation_by_id(
        db,
        investigation_id,
        current_user,
    )

    if investigation is None:
        return False

    if current_user.role != "admin":
        raise PermissionError(
            "Only administrators can delete investigations."
        )

    try:
        db.delete(investigation)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
