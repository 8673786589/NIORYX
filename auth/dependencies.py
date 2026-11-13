
import logging

import jwt

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from database.connection import get_db
from models.user import User
from auth.security import decode_access_token


logger = logging.getLogger("nioryx.auth")

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer_scheme
    ),
    db: Session = Depends(get_db)
) -> User:
    """
    Identify the account associated with a valid JWT.

    Reject missing, invalid, expired, outdated, or inactive accounts.
    """

    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required or token is invalid.",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = decode_access_token(credentials.credentials)

        user_id = payload.get("sub")
        token_version = payload.get("ver")

        if not isinstance(user_id, str) or not user_id.strip():
            raise unauthorized

        if (
            isinstance(token_version, bool)
            or not isinstance(token_version, int)
            or token_version < 0
        ):
            raise unauthorized

    except jwt.InvalidTokenError:
        raise unauthorized

    user = (
        db.query(User)
        .filter(User.user_id == user_id)
        .first()
    )

    if user is None or not user.is_active:
        raise unauthorized

    if token_version != user.token_version:
        logger.info(
            "Rejected outdated authentication token | user_id=%s",
            user.user_id
        )
        raise unauthorized

    return user


def require_roles(*allowed_roles: str):
    """
    Create a dependency that restricts access to specified roles.
    """

    if not allowed_roles:
        raise ValueError("At least one allowed role is required.")

    def role_checker(
        current_user: User = Depends(get_current_user)
    ) -> User:

        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource."
            )

        return current_user

    return role_checker
