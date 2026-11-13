
import logging
import os
from typing import Any

import resend
from dotenv import load_dotenv


load_dotenv()

logger = logging.getLogger("nioryx.email")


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

    Configuration is read at call time.
    Never logs API keys, email addresses, or email content.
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
        "onboarding@resend.dev"
    )

    if not api_key or not api_key.strip():
        raise EmailServiceError(
            "Email service is not configured."
        )

    if not from_email or not from_email.strip():
        raise EmailServiceError(
            "Email sender is not configured."
        )

    resend.api_key = api_key.strip()

    params: dict[str, Any] = {
        "from": from_email.strip(),
        "to": [to_email.strip()],
        "subject": subject.strip(),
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
            email_id
        )

        return email_id

    except EmailServiceError:
        raise

    except Exception as exc:
        logger.error(
            "Email delivery request failed. Error type: %s",
            type(exc).__name__
        )

        raise EmailServiceError(
            "Unable to send email through Resend."
        ) from exc
