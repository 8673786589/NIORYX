
import logging
import os
from typing import Any

import resend
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
RESEND_FROM_EMAIL = os.getenv("RESEND_FROM_EMAIL", "onboarding@resend.dev")


class EmailServiceError(Exception):
    """Raised when NIORYX cannot send an email."""


def send_email(
    to_email: str,
    subject: str,
    html: str,
) -> str:
    """
    Send an email through Resend.

    Returns the Resend email ID when successful.
    Never logs API keys or email content.
    """
    if not RESEND_API_KEY:
        raise EmailServiceError(
            "Email service is not configured. Check RESEND_API_KEY in .env."
        )

    if not to_email or not subject or not html:
        raise ValueError("Recipient, subject, and HTML content are required.")

    resend.api_key = RESEND_API_KEY

    params: dict[str, Any] = {
        "from": RESEND_FROM_EMAIL,
        "to": [to_email],
        "subject": subject,
        "html": html,
    }

    try:
        response = resend.Emails.send(params)
        email_id = getattr(response, "id", None)

        if not email_id:
            raise EmailServiceError(
                "Resend did not return an email ID."
            )

        logger.info("Email accepted by Resend. Email ID: %s", email_id)
        return email_id

    except EmailServiceError:
        raise
    except Exception as exc:
        logger.exception("Resend email delivery request failed.")
        raise EmailServiceError(
            "Unable to send email through Resend."
        ) from exc
