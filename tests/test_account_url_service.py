
import pytest

from services.account_url_service import (
    AccountURLConfigurationError,
    get_app_base_url,
    build_account_action_url,
)


def test_get_local_application_url(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    assert get_app_base_url() == "http://127.0.0.1:8000"


def test_get_public_https_application_url(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "https://nioryx.example.com"
    )

    assert get_app_base_url() == "https://nioryx.example.com"


def test_missing_application_url_is_rejected(monkeypatch):
    monkeypatch.delenv(
        "APP_BASE_URL",
        raising=False
    )

    with pytest.raises(AccountURLConfigurationError):
        get_app_base_url()


@pytest.mark.parametrize(
    "unsafe_url",
    [
        "http://example.com",
        "ftp://example.com",
        "https://user:password@example.com",
        "https://example.com/path",
        "https://example.com?redirect=evil",
        "https://example.com#fragment",
        "not-a-valid-url",
    ]
)
def test_unsafe_application_urls_are_rejected(
    monkeypatch,
    unsafe_url
):
    monkeypatch.setenv("APP_BASE_URL", unsafe_url)

    with pytest.raises(AccountURLConfigurationError):
        get_app_base_url()


def test_verification_url_is_generated(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    url = build_account_action_url(
        "verify-email",
        "test-verification-token"
    )

    assert url == (
        "http://127.0.0.1:8000/auth/verify-email"
        "#token=test-verification-token"
    )


def test_password_reset_url_is_generated(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    url = build_account_action_url(
        "reset-password",
        "test-reset-token"
    )

    assert url == (
        "http://127.0.0.1:8000/auth/reset-password"
        "#token=test-reset-token"
    )


def test_unsupported_account_action_is_rejected(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    with pytest.raises(ValueError):
        build_account_action_url(
            "admin-login",
            "test-token"
        )


def test_empty_token_is_rejected(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    with pytest.raises(ValueError):
        build_account_action_url(
            "verify-email",
            ""
        )


def test_token_is_url_encoded(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    url = build_account_action_url(
        "verify-email",
        "token with spaces"
    )

    assert url.endswith(
        "#token=token%20with%20spaces"
    )


def test_token_is_not_in_query_string(monkeypatch):
    monkeypatch.setenv(
        "APP_BASE_URL",
        "http://127.0.0.1:8000"
    )

    url = build_account_action_url(
        "verify-email",
        "private-token"
    )

    assert "?" not in url
    assert "#token=private-token" in url
