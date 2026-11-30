
import os
import logging
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.connection import get_db
from models.user import User
from services.auth_session_service import create_session
from auth.security import hash_password, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

logger = logging.getLogger("nioryx.google_auth")
router = APIRouter(tags=["Google Authentication"])


@router.post("/auth/google")
def google_sign_in(payload: dict, db: Session = Depends(get_db)):
    credential = payload.get("credential")
    client_id = os.getenv("GOOGLE_CLIENT_ID")

    if not client_id:
        raise HTTPException(status_code=503, detail="Google sign-in is not configured.")

    if not isinstance(credential, str) or not credential:
        raise HTTPException(status_code=400, detail="Google credential is missing.")

    try:
        from google.oauth2 import id_token
        from google.auth.transport.requests import Request

        claims = id_token.verify_oauth2_token(
            credential,
            Request(),
            client_id,
        )
    except Exception:
        logger.warning("Google token verification failed.")
        raise HTTPException(status_code=401, detail="Google authentication failed.")

    email = claims.get("email", "").strip().lower()
    verified = claims.get("email_verified", False)

    if not email or verified is not True:
        raise HTTPException(status_code=401, detail="Google email is not verified.")

    user = db.query(User).filter(User.email == email).first()

    try:
        if user is None:
            user = User(
                email=email,
                password_hash=hash_password(secrets.token_urlsafe(48)),
                role="analyst",
                is_active=True,
                email_verified=True,
                email_verified_at=datetime.now(timezone.utc),
                token_version=0,
            )
            db.add(user)
            db.flush()
        else:
            if not user.is_active:
                raise HTTPException(status_code=403, detail="This account is disabled.")

            if not user.email_verified:
                user.email_verified = True
                user.email_verified_at = datetime.now(timezone.utc)

        expires_delta = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        expires_at = datetime.now(timezone.utc) + expires_delta

        auth_session = create_session(
            db=db,
            user_id=user.user_id,
            token_version=user.token_version,
            expires_at=expires_at,
        )

        access_token = create_access_token(
            subject=user.user_id,
            expires_delta=expires_delta,
            token_version=user.token_version,
            jti=auth_session.jti,
        )

        db.commit()

        return {
            "access_token": access_token,
            "token_type": "bearer",
        }

    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        logger.exception("Google sign-in session creation failed.")
        raise HTTPException(status_code=500, detail="Unable to complete Google sign-in.")
