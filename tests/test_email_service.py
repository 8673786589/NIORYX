
from types import SimpleNamespace
from unittest.mock import patch

import pytest

from services.email_service import (
    EmailServiceError,
    send_email,
)


@pytest.fixture
def email_environment(monkeypatch):
    monkeypatch.setenv(
        "RESEND_API_KEY",
        "test-api-key-not-real"
    )
    monkeypatch.setenv(
        "RESEND_FROM_EMAIL",
        "test@example.com"
    )


def test_send_email_success(email_environment):
    mock_response = SimpleNamespace(
        id="test-email-id"
    )

    with patch(
        "services.email_service.resend.Emails.send",
        return_value=mock_response
    ) as mock_send:

        result = send_email(
            "recipient@example.com",
            "NIORYX Test",
            "<h1>Test email</h1>"
        )

    assert result == "test-email-id"

    mock_send.assert_called_once()

    sent_params = mock_send.call_args.args[0]

    assert sent_params["from"] == "test@example.com"
    assert sent_params["to"] == ["recipient@example.com"]
    assert sent_params["subject"] == "NIORYX Test"
    assert sent_params["html"] == "<h1>Test email</h1>"


def test_send_email_fails_without_api_key(monkeypatch):
    monkeypatch.delenv(
        "RESEND_API_KEY",
        raising=False
    )

    with pytest.raises(EmailServiceError):
        send_email(
            "recipient@example.com",
            "Test",
            "<p>Test</p>"
        )


@pytest.mark.parametrize(
    ("recipient", "subject", "html"),
    [
        ("", "Test", "<p>Test</p>"),
        ("recipient@example.com", "", "<p>Test</p>"),
        ("recipient@example.com", "Test", ""),
        ("   ", "Test", "<p>Test</p>"),
    ]
)
def test_send_email_rejects_empty_inputs(
    recipient,
    subject,
    html,
    email_environment
):
    with pytest.raises(ValueError):
        send_email(
            recipient,
            subject,
            html
        )


def test_send_email_fails_when_provider_returns_no_id(
    email_environment
):
    mock_response = SimpleNamespace(id=None)

    with patch(
        "services.email_service.resend.Emails.send",
        return_value=mock_response
    ):
        with pytest.raises(EmailServiceError):
            send_email(
                "recipient@example.com",
                "Test",
                "<p>Test</p>"
            )


def test_send_email_handles_provider_failure(
    email_environment,
    monkeypatch,
):
    # Outside development there is no log fallback: failures must raise.
    monkeypatch.setenv("ENVIRONMENT", "production")
    with patch(
        "services.email_service.resend.Emails.send",
        side_effect=RuntimeError("Simulated provider failure")
    ):
        with pytest.raises(EmailServiceError):
            send_email(
                "recipient@example.com",
                "Test",
                "<p>Test</p>"
            )
