
import logging
import os
import re
from typing import Any

import resend
from dotenv import load_dotenv


load_dotenv()

logger = logging.getLogger("nioryx.email")


class EmailServiceError(Exception):
    """Raised when NIORYX cannot send an email."""


def _redact_sensitive_values(
    message: str,
    sensitive_values: list[str],
) -> str:
    """Remove known sensitive values from diagnostic messages."""

    for value in sorted(
        (v for v in sensitive_values if v),
        key=len,
        reverse=True,
    ):
        message = message.replace(value, "[REDACTED]")

    return message


def _get_safe_validation_details(
    exc: Exception,
    sensitive_values: list[str],
) -> str:
    """Extract safe validation details across different SDK versions."""

    errors = getattr(exc, "errors", None)

    if callable(errors):
        try:
            errors = errors()
        except Exception:
            errors = None

    if isinstance(errors, list):
        safe_errors = []

        for item in errors:
            if isinstance(item, dict):
                safe_errors.append({
                    "type": item.get("type"),
                    "loc": item.get("loc"),
                    "msg": item.get("msg"),
                })

        if safe_errors:
            return _redact_sensitive_values(
                repr(safe_errors),
                sensitive_values,
            )

    safe_message = str(exc).strip()

    if not safe_message:
        safe_message = "No additional error details available."

    return _redact_sensitive_values(
        safe_message,
        sensitive_values,
    )


def send_email(
    to_email: str,
    subject: str,
    html: str,
) -> str:
    """
    Send an email through Resend.

    Returns the Resend email ID when successful.

    Configuration is read at call time.
    Never intentionally logs API keys, email addresses,
    or email content.
    """

    if not to_email or not to_email.strip():
        raise ValueError("A valid recipient email is required.")

    if not subject or not subject.strip():
        raise ValueError("An email subject is required.")

    if not html or not html.strip():
        raise ValueError("Email HTML content is required.")

    api_key = os.getenv("RESEND_API_KEY")

    from_email = os.getenv(
        "RESEND_FROM_EMAIL",
        "onboarding@resend.dev",
    )

    if not api_key or not api_key.strip():
        raise EmailServiceError(
            "Email service is not configured."
        )

    if not from_email or not from_email.strip():
        raise EmailServiceError(
            "Email sender is not configured."
        )

    api_key = api_key.strip()
    from_email = from_email.strip()
    recipient = to_email.strip()
    email_subject = subject.strip()

    sensitive_values = [
        api_key,
        recipient,
        from_email,
        email_subject,
        html,
    ]

    resend.api_key = api_key

    params: dict[str, Any] = {
        "from": from_email,
        "to": [recipient],
        "subject": email_subject,
        "html": html,
    }

    try:
        response = resend.Emails.send(params)

        email_id = getattr(response, "id", None)

        if not isinstance(email_id, str) or not email_id.strip():
            raise EmailServiceError(
                "Email provider did not confirm the request."
            )

        logger.info(
            "Email accepted by Resend. Email ID: %s",
            email_id,
        )

        return email_id

    except EmailServiceError:
        raise

    except Exception as exc:
        details = _get_safe_validation_details(
            exc,
            sensitive_values,
        )

        logger.error(
            "Email provider request failed. "
            "Exception type: %s. Details: %s",
            type(exc).__name__,
            details,
        )

        # LOCAL DEVELOPMENT ONLY: Resend's test mode only delivers to the
        # account owner. Instead of failing sign-up, print the email's links
        # to the backend terminal so the account can still be verified.
        # Never active when ENVIRONMENT is anything other than "development".
        if os.getenv("ENVIRONMENT", "").strip().lower() == "development":
            links = re.findall(r'href="([^"]+)"', html)

            logger.warning(
                "DEV EMAIL FALLBACK | subject=%s | open this link to continue: %s",
                email_subject,
                " ".join(dict.fromkeys(links)) or "(no link in email)",
            )

            return "dev-console-fallback"

        raise EmailServiceError(
            "Unable to send email through Resend."
        ) from exc
