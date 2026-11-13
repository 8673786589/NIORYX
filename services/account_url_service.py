
import os
from urllib.parse import quote, urlsplit

from dotenv import load_dotenv


load_dotenv()


class AccountURLConfigurationError(Exception):
    """Raised when the application URL is missing or unsafe."""


def get_app_base_url() -> str:
    """
    Return the configured NIORYX application URL.

    Local HTTP is permitted only for loopback development addresses.
    Public application URLs must use HTTPS.
    """

    raw_url = os.getenv("APP_BASE_URL", "").strip()

    if not raw_url:
        raise AccountURLConfigurationError(
            "APP_BASE_URL is not configured."
        )

    try:
        parsed = urlsplit(raw_url)
        hostname = parsed.hostname
    except ValueError as exc:
        raise AccountURLConfigurationError(
            "APP_BASE_URL is invalid."
        ) from exc

    if (
        parsed.scheme not in {"http", "https"}
        or not hostname
        or parsed.username is not None
        or parsed.password is not None
        or parsed.query
        or parsed.fragment
    ):
        raise AccountURLConfigurationError(
            "APP_BASE_URL is invalid."
        )

    if parsed.path not in {"", "/"}:
        raise AccountURLConfigurationError(
            "APP_BASE_URL must not contain a path."
        )

    local_hosts = {
        "localhost",
        "127.0.0.1",
        "::1",
    }

    if parsed.scheme == "http" and hostname not in local_hosts:
        raise AccountURLConfigurationError(
            "Public application URLs must use HTTPS."
        )

    return raw_url.rstrip("/")


def build_account_action_url(
    action: str,
    token: str,
) -> str:
    """
    Build a secure account-action URL.

    The token is placed in the URL fragment, not the query string.
    Browsers do not send URL fragments in HTTP requests.
    """

    allowed_actions = {
        "verify-email",
        "reset-password",
    }

    if action not in allowed_actions:
        raise ValueError("Unsupported account action.")

    if not token or not token.strip():
        raise ValueError("Account-action token cannot be empty.")

    base_url = get_app_base_url()

    encoded_token = quote(token, safe="")

    return (
        f"{base_url}/auth/{action}"
        f"#token={encoded_token}"
    )
