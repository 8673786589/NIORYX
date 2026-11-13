
from services.account_pages import (
    verification_page,
    password_reset_page,
)


def test_verification_page_returns_html():
    response = verification_page()
    html = response.body.decode("utf-8")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "Verify your email" in html
    assert "/auth/verify-email/confirm" in html


def test_password_reset_page_returns_html():
    response = password_reset_page()
    html = response.body.decode("utf-8")

    assert response.status_code == 200
    assert "text/html" in response.headers["content-type"]
    assert "Reset your password" in html
    assert "/auth/reset-password/confirm" in html


def test_account_pages_disable_caching():
    for response in (
        verification_page(),
        password_reset_page(),
    ):
        assert response.headers["cache-control"] == "no-store, max-age=0"
        assert response.headers["pragma"] == "no-cache"


def test_account_pages_prevent_referrer_leaks():
    for response in (
        verification_page(),
        password_reset_page(),
    ):
        assert response.headers["referrer-policy"] == "no-referrer"


def test_account_pages_have_content_security_policy():
    for response in (
        verification_page(),
        password_reset_page(),
    ):
        policy = response.headers["content-security-policy"]

        assert "default-src 'none'" in policy
        assert "connect-src 'self'" in policy
        assert "frame-ancestors 'none'" in policy


def test_account_pages_read_tokens_from_url_fragment():
    for response in (
        verification_page(),
        password_reset_page(),
    ):
        html = response.body.decode("utf-8")

        assert "window.location.hash" in html
        assert "window.history.replaceState" in html


def test_account_pages_submit_tokens_using_post():
    verification = verification_page().body.decode("utf-8")
    reset = password_reset_page().body.decode("utf-8")

    assert 'method: "POST"' in verification
    assert 'method: "POST"' in reset

    assert "/auth/verify-email/confirm" in verification
    assert "/auth/reset-password/confirm" in reset
