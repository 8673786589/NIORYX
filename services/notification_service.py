
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from models.notification import Notification
from models.user import User


def create_notification(
    db: Session,
    user_id: str,
    title: str,
    message: str,
    level: str = "INFO",
    transaction_id: str | None = None,
) -> Notification:
    if level not in {"INFO", "WARNING", "CRITICAL"}:
        raise ValueError("Invalid notification level.")

    notification = Notification(
        notification_id=str(uuid4()),
        user_id=user_id,
        transaction_id=transaction_id,
        title=title,
        message=message,
        level=level,
        is_read=False,
    )

    try:
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification
    except Exception:
        db.rollback()
        raise


def get_user_notifications(
    db: Session,
    current_user: User,
    unread_only: bool = False,
) -> list[Notification]:
    query = db.query(Notification).filter(
        Notification.user_id == current_user.user_id
    )

    if unread_only:
        query = query.filter(Notification.is_read.is_(False))

    return (
        query
        .order_by(Notification.created_at.desc())
        .all()
    )


def get_unread_notification_count(
    db: Session,
    current_user: User,
) -> int:
    return (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.user_id,
            Notification.is_read.is_(False),
        )
        .count()
    )


def mark_notification_as_read(
    db: Session,
    notification_id: str,
    current_user: User,
) -> Notification | None:
    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.user_id == current_user.user_id,
        )
        .first()
    )

    if notification is None:
        return None

    notification.is_read = True

    try:
        db.commit()
        db.refresh(notification)
        return notification
    except Exception:
        db.rollback()
        raise


def mark_all_notifications_as_read(
    db: Session,
    current_user: User,
) -> int:
    try:
        updated_count = (
            db.query(Notification)
            .filter(
                Notification.user_id == current_user.user_id,
                Notification.is_read.is_(False),
            )
            .update(
                {"is_read": True},
                synchronize_session=False,
            )
        )

        db.commit()
        return updated_count

    except Exception:
        db.rollback()
        raise


def delete_notification(
    db: Session,
    notification_id: str,
    current_user: User,
) -> bool:
    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.user_id == current_user.user_id,
        )
        .first()
    )

    if notification is None:
        return False

    try:
        db.delete(notification)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
