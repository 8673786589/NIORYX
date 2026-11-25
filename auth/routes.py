
import logging

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from database.connection import get_db
from models.user import User
from models.account_action_token import AccountActionToken

from auth.schemas import (
    UserRegister,
    RegistrationResponse,
    UserLogin,
    UserResponse,
    TokenResponse,
    EmailVerificationRequest,
    ResendVerificationRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    AccountMessageResponse,
)

from auth.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    DUMMY_PASSWORD_HASH,
    ACCESS_TOKEN_EXPIRE_MINUTES,
)

from auth.dependencies import get_current_user

from services.account_pages import (
    verification_page,
    password_reset_page,
)

from services.account_token_service import (
    EMAIL_VERIFICATION,
    PASSWORD_RESET,
    AccountTokenError,
    create_action_token,
    validate_action_token,
    consume_action_token,
)

from services.account_url_service import (
    AccountURLConfigurationError,
    build_account_action_url,
)

from services.email_service import (
    EmailServiceError,
    send_email,
)

from services.email_templates import (
    verification_email,
    password_reset_email,
    password_changed_email,
)

from services.auth_session_service import (
    create_session,
    revoke_session,
    revoke_all_user_sessions,
)

from services.login_rate_limit_service import (
    build_login_keys,
    is_login_blocked,
    record_login_failure,
    reset_login_attempts,
)


logger = logging.getLogger("nioryx.auth")

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

logout_bearer_scheme = HTTPBearer(auto_error=False)

VERIFICATION_RESEND_COOLDOWN_SECONDS = 60
PASSWORD_RESET_COOLDOWN_SECONDS = 60

GENERIC_VERIFICATION_RESEND_MESSAGE = (
    "If an eligible account exists, "
    "a verification email will be sent shortly."
)

GENERIC_PASSWORD_RESET_MESSAGE = (
    "If an eligible account exists, "
    "a password-reset email will be sent shortly."
)


# --------------------------------------------------
# TEMPORARY ACCOUNT SECURITY PAGES
# --------------------------------------------------

@router.get(
    "/verify-email",
    response_class=HTMLResponse,
    include_in_schema=False,
)
def show_email_verification_page():
    """Display the verification page without consuming a token."""

    return verification_page()


@router.get(
    "/reset-password",
    response_class=HTMLResponse,
    include_in_schema=False,
)
def show_password_reset_page():
    """Display the password-reset page without consuming a token."""

    return password_reset_page()


# --------------------------------------------------
# REGISTRATION
# --------------------------------------------------

@router.post(
    "/register",
    response_model=RegistrationResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    user_data: UserRegister,
    db: Session = Depends(get_db),
):
    """Register an unverified analyst account and send verification."""

    normalized_email = str(user_data.email).strip().lower()

    existing_user = (
        db.query(User)
        .filter(User.email == normalized_email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    new_user = User(
        email=normalized_email,
        password_hash=hash_password(user_data.password),
        role="analyst",
        is_active=True,
        email_verified=False,
    )

    try:
        db.add(new_user)
        db.flush()

        raw_token, _ = create_action_token(
            db=db,
            user_id=new_user.user_id,
            purpose=EMAIL_VERIFICATION,
        )

        verification_url = build_account_action_url(
            "verify-email",
            raw_token,
        )

        email_html = verification_email(verification_url)

        send_email(
            to_email=normalized_email,
            subject="Verify your NIORYX email address",
            html=email_html,
        )

        db.commit()

    except (EmailServiceError, AccountURLConfigurationError) as exc:
        db.rollback()

        logger.error(
            "Registration email delivery or URL configuration failed | error_type=%s",
            type(exc).__name__,
        )

        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Registration is temporarily unavailable. "
                "Please try again later."
            ),
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    except Exception:
        db.rollback()
        logger.exception(
            "Registration failed due to an unexpected internal error."
        )
        raise

    logger.info(
        "Unverified user account registered | user_id=%s",
        new_user.user_id,
    )

    return RegistrationResponse(
        message=(
            "Registration successful. "
            "Check your email to verify your NIORYX account."
        ),
        email=normalized_email,
        email_verification_required=True,
    )


# --------------------------------------------------
# RESEND EMAIL VERIFICATION
# --------------------------------------------------

@router.post(
    "/resend-verification",
    response_model=AccountMessageResponse,
)
def resend_email_verification(
    request_data: ResendVerificationRequest,
    db: Session = Depends(get_db),
):
    """
    Resend an email-verification link when appropriate.
    """

    generic_response = AccountMessageResponse(
        message=GENERIC_VERIFICATION_RESEND_MESSAGE,
    )

    normalized_email = str(request_data.email).strip().lower()

    user = (
        db.query(User)
        .filter(
            User.email == normalized_email,
            User.is_active.is_(True),
            User.email_verified.is_(False),
        )
        .with_for_update()
        .first()
    )

    if user is None:
        return generic_response

    cooldown_cutoff = (
        datetime.now(timezone.utc)
        - timedelta(seconds=VERIFICATION_RESEND_COOLDOWN_SECONDS)
    )

    recent_token = (
        db.query(AccountActionToken)
        .filter(
            AccountActionToken.user_id == user.user_id,
            AccountActionToken.purpose == EMAIL_VERIFICATION,
            AccountActionToken.created_at >= cooldown_cutoff,
        )
        .first()
    )

    if recent_token is not None:
        return generic_response

    try:
        raw_token, _ = create_action_token(
            db=db,
            user_id=user.user_id,
            purpose=EMAIL_VERIFICATION,
        )

        verification_url = build_account_action_url(
            "verify-email",
            raw_token,
        )

        email_html = verification_email(verification_url)

        send_email(
            to_email=normalized_email,
            subject="Verify your NIORYX email address",
            html=email_html,
        )

        db.commit()

        logger.info(
            "Verification email resent | user_id=%s",
            user.user_id,
        )

    except (
        EmailServiceError,
        AccountURLConfigurationError,
    ):
        db.rollback()

        logger.error(
            "Verification resend failed | email delivery or URL configuration failure"
        )

    except Exception:
        db.rollback()

        logger.exception(
            "Verification resend failed due to an unexpected internal error."
        )

    return generic_response


# --------------------------------------------------
# FORGOT PASSWORD
# --------------------------------------------------

@router.post(
    "/forgot-password",
    response_model=AccountMessageResponse,
)
def forgot_password(
    request_data: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """
    Request a password-reset email.

    The response is identical for unknown, inactive,
    unverified, and eligible accounts.
    """

    generic_response = AccountMessageResponse(
        message=GENERIC_PASSWORD_RESET_MESSAGE,
    )

    normalized_email = str(request_data.email).strip().lower()

    user = (
        db.query(User)
        .filter(
            User.email == normalized_email,
            User.is_active.is_(True),
            User.email_verified.is_(True),
        )
        .with_for_update()
        .first()
    )

    if user is None:
        return generic_response

    cooldown_cutoff = (
        datetime.now(timezone.utc)
        - timedelta(seconds=PASSWORD_RESET_COOLDOWN_SECONDS)
    )

    recent_token = (
        db.query(AccountActionToken)
        .filter(
            AccountActionToken.user_id == user.user_id,
            AccountActionToken.purpose == PASSWORD_RESET,
            AccountActionToken.created_at >= cooldown_cutoff,
        )
        .first()
    )

    if recent_token is not None:
        return generic_response

    try:
        raw_token, _ = create_action_token(
            db=db,
            user_id=user.user_id,
            purpose=PASSWORD_RESET,
        )

        reset_url = build_account_action_url(
            "reset-password",
            raw_token,
        )

        email_html = password_reset_email(reset_url)

        send_email(
            to_email=normalized_email,
            subject="Reset your NIORYX password",
            html=email_html,
        )

        db.commit()

        logger.info(
            "Password-reset email requested | user_id=%s",
            user.user_id,
        )

    except (
        EmailServiceError,
        AccountURLConfigurationError,
    ):
        db.rollback()

        logger.error(
            "Password-reset request failed | email delivery or URL configuration failure"
        )

    except Exception:
        db.rollback()

        logger.exception(
            "Password-reset request failed due to an unexpected internal error."
        )

    return generic_response


# --------------------------------------------------
# EMAIL VERIFICATION CONFIRMATION
# --------------------------------------------------

@router.post(
    "/verify-email/confirm",
    response_model=AccountMessageResponse,
)
def confirm_email_verification(
    request_data: EmailVerificationRequest,
    db: Session = Depends(get_db),
):
    """Verify an account using a valid, unused email token."""

    try:
        token_record = validate_action_token(
            db=db,
            raw_token=request_data.token,
            purpose=EMAIL_VERIFICATION,
        )

        if token_record is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verification link is invalid or expired.",
            )

        user = (
            db.query(User)
            .filter(User.user_id == token_record.user_id)
            .with_for_update()
            .first()
        )

        if user is None or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verification link is invalid or expired.",
            )

        if user.email_verified:
            consume_action_token(token_record)
            db.commit()

            return AccountMessageResponse(
                message="Your email address is already verified.",
            )

        user.email_verified = True
        user.email_verified_at = datetime.now(timezone.utc)

        consume_action_token(token_record)

        db.commit()

        logger.info(
            "User email successfully verified | user_id=%s",
            user.user_id,
        )

        return AccountMessageResponse(
            message="Your NIORYX email address has been verified successfully.",
        )

    except HTTPException:
        db.rollback()
        raise

    except AccountTokenError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification link is invalid or expired.",
        )


# --------------------------------------------------
# PASSWORD RESET CONFIRMATION
# --------------------------------------------------

@router.post(
    "/reset-password/confirm",
    response_model=AccountMessageResponse,
)
def confirm_password_reset(
    request_data: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    """
    Set a new password using a valid password-reset token.

    The password update, token consumption, and token-version
    increment are committed together.

    The notification email is sent only after the commit.
    """

    try:
        token_record = validate_action_token(
            db=db,
            raw_token=request_data.token,
            purpose=PASSWORD_RESET,
        )

        if token_record is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password-reset link is invalid or expired.",
            )

        user = (
            db.query(User)
            .filter(User.user_id == token_record.user_id)
            .with_for_update()
            .first()
        )

        if (
            user is None
            or not user.is_active
            or not user.email_verified
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password-reset link is invalid or expired.",
            )

        if verify_password(
            request_data.new_password,
            user.password_hash,
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your new password must be different from your current password.",
            )

        user.password_hash = hash_password(
            request_data.new_password
        )

        user.token_version += 1

        # Revoke all persistent sessions belonging to this account.
        revoke_all_user_sessions(
            db,
            user.user_id,
        )

        consume_action_token(token_record)

        user_id = user.user_id
        user_email = user.email

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except AccountTokenError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password-reset link is invalid or expired.",
        )

    except Exception:
        db.rollback()

        logger.exception(
            "Password reset failed due to an unexpected internal error."
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to reset your password right now. Please try again.",
        )

    try:
        notification_html = password_changed_email()

        send_email(
            to_email=user_email,
            subject="Your NIORYX password was changed",
            html=notification_html,
        )

    except Exception:
        logger.exception(
            "Password changed, but the security notification email failed | user_id=%s",
            user_id,
        )

    logger.info(
        "Password successfully reset | user_id=%s",
        user_id,
    )

    return AccountMessageResponse(
        message=(
            "Your NIORYX password has been reset successfully. "
            "Please log in using your new password."
        ),
    )


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@router.post(
    "/login",
    response_model=TokenResponse,
)
def login_user(
    login_data: UserLogin,
    request: Request,
    db: Session = Depends(get_db),
):
    """
    Authenticate an account with persistent rate limiting
    and database-backed session creation.
    """

    normalized_email = str(login_data.email).strip().lower()

    # Use the connection address as the source identifier.
    # Do not trust arbitrary forwarded headers by default.
    source_identifier = (
        request.client.host
        if request.client is not None
        else "unknown"
    )

    login_keys, failure_keys = build_login_keys(
        normalized_email,
        source_identifier,
    )

    # Check account and source-level blocks before password verification.
    if is_login_blocked(db, login_keys):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many login attempts. Please try again later.",
        )

    user = (
        db.query(User)
        .filter(User.email == normalized_email)
        .first()
    )

    # Use the real hash when the account exists.
    # Otherwise, use the dummy hash to perform Argon2 verification.
    password_hash_to_verify = (
        user.password_hash
        if user is not None
        else DUMMY_PASSWORD_HASH
    )

    password_valid = verify_password(
        login_data.password,
        password_hash_to_verify,
    )

    # Invalid credentials and inactive accounts use the same response.
    if (
        user is None
        or not user.is_active
        or not password_valid
    ):
        record_login_failure(db, failure_keys)

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Rate-limit attempts for accounts that have not verified email.
    if not user.email_verified:
        record_login_failure(db, failure_keys)

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before signing in.",
        )

    # Create a database session and a matching JWT.
    expires_delta = timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES,
    )

    expires_at = datetime.now(timezone.utc) + expires_delta

    try:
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

        # Persist the session before returning its token.
        db.commit()

    except Exception:
        db.rollback()

        logger.exception(
            "Login session creation failed | user_id=%s",
            user.user_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to sign in right now. Please try again.",
        )

    # Reset only the account-specific counter.
    # Do not clear the shared source/IP counter.
    try:
        reset_login_attempts(
            db,
            [login_keys[0]],
        )
    except Exception:
        logger.exception(
            "Failed to reset account login counter | user_id=%s",
            user.user_id,
        )

    logger.info(
        "User login successful | user_id=%s",
        user.user_id,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


# --------------------------------------------------
# CHANGE PASSWORD - AUTHENTICATED USER
# --------------------------------------------------

@router.post(
    "/change-password",
    response_model=AccountMessageResponse,
)
def change_password(
    request_data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Change the password of the currently authenticated account.

    The password update and token-version increment are
    committed together. Existing access tokens are invalidated.

    The notification email is sent after the database commit.
    """

    try:
        user = (
            db.query(User)
            .filter(User.user_id == current_user.user_id)
            .populate_existing()
            .with_for_update()
            .first()
        )

        if user is None or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Your account is not available.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not verify_password(
            request_data.current_password,
            user.password_hash,
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your current password is incorrect.",
            )

        if verify_password(
            request_data.new_password,
            user.password_hash,
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your new password must be different from your current password.",
            )

        user.password_hash = hash_password(
            request_data.new_password
        )

        user.token_version += 1

        # Revoke every persistent session for this account.
        # The password change, token-version update, and session
        # revocation are committed together.
        revoke_all_user_sessions(
            db,
            user.user_id,
        )

        user_id = user.user_id
        user_email = user.email

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        logger.exception(
            "Authenticated password change failed | user_id=%s",
            current_user.user_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to change your password right now. Please try again.",
        )

    try:
        notification_html = password_changed_email()

        send_email(
            to_email=user_email,
            subject="Your NIORYX password was changed",
            html=notification_html,
        )

    except Exception:
        logger.exception(
            "Password changed, but the security notification email failed | user_id=%s",
            user_id,
        )

    logger.info(
        "Authenticated password change successful | user_id=%s",
        user_id,
    )

    return AccountMessageResponse(
        message=(
            "Your password has been changed successfully. "
            "Please log in again using your new password."
        ),
    )


# --------------------------------------------------
# AUTHENTICATED ACCOUNT
# --------------------------------------------------

@router.get(
    "/me",
    response_model=UserResponse,
)
def get_my_account(
    current_user: User = Depends(get_current_user),
):
    """Return safe information about the authenticated account."""

    return current_user


# --------------------------------------------------
# LOGOUT - CURRENT AUTHENTICATED SESSION
# --------------------------------------------------

@router.post(
    "/logout",
    response_model=AccountMessageResponse,
)
def logout_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        logout_bearer_scheme
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Revoke the currently authenticated persistent session.

    After successful revocation, the associated access token
    can no longer authenticate requests.
    """

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required or token is invalid.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(
            credentials.credentials
        )

        jti = payload.get("jti")

        if not isinstance(jti, str) or not jti.strip():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required or token is invalid.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        revoked = revoke_session(
            db=db,
            jti=jti,
            user_id=current_user.user_id,
        )

        if not revoked:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required or token is invalid.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()

        logger.exception(
            "Logout failed | user_id=%s",
            current_user.user_id,
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to log out right now. Please try again.",
        )

    logger.info(
        "User session revoked successfully | user_id=%s",
        current_user.user_id,
    )

    return AccountMessageResponse(
        message="You have been logged out successfully.",
    )
