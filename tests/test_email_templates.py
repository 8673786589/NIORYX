
from services.email_templates import (
    verification_email,
    password_reset_email,
    password_changed_email,
)


def test_verification_email_contains_expected_content():
    html = verification_email(
        "https://example.com/verify?token=test-token"
    )

    assert "Verify your email address" in html
    assert "Verify email address" in html
    assert "expires in 30 minutes" in html
    assert "test-token" in html
    assert "NIORYX" in html


def test_password_reset_email_contains_expected_content():
    html = password_reset_email(
        "https://example.com/reset?token=test-token"
    )

    assert "Reset your password" in html
    assert "Reset password" in html
    assert "expires in 15 minutes" in html
    assert "only be used once" in html
    assert "test-token" in html


def test_password_changed_email_contains_expected_content():
    html = password_changed_email()

    assert "Your password was changed" in html
    assert "successfully changed" in html
    assert "NIORYX" in html


def test_email_templates_use_html_document_structure():
    templates = [
        verification_email("https://example.com/verify"),
        password_reset_email("https://example.com/reset"),
        password_changed_email(),
    ]

    for html in templates:
        assert "<!DOCTYPE html>" in html
        assert "<html" in html
        assert "</html>" in html
        assert "Financial Fraud Intelligence" in html


def test_verification_email_escapes_malicious_url_content():
    malicious_url = (
        'https://example.com/verify?value=">'
        '<img src=x onerror=alert(1)>'
    )

    html = verification_email(malicious_url)

    # The injected HTML must be escaped, not rendered as an element.
    assert "<img" not in html
    assert "&lt;img" in html
    assert "&quot;" in html


def test_password_reset_email_escapes_malicious_url_content():
    malicious_url = (
        'https://example.com/reset?value=">'
        '<script>alert(1)</script>'
    )

    html = password_reset_email(malicious_url)

    # The injected script must remain harmless HTML text.
    assert "<script>" not in html
    assert "&lt;script&gt;" in html
    assert "&quot;" in html
