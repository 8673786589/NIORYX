
from html import escape


BRAND_NAME = "NIORYX"
BRAND_TAGLINE = "Financial Fraud Intelligence"


def _email_layout(
    heading: str,
    message: str,
    action_label: str | None = None,
    action_url: str | None = None,
    expiry_notice: str | None = None,
) -> str:
    """Build a consistent, responsive NIORYX security email."""

    safe_heading = escape(heading)
    safe_message = escape(message)

    action_html = ""

    if action_label and action_url:
        safe_label = escape(action_label)
        safe_url = escape(action_url, quote=True)

        action_html = f"""
        <div style="text-align:center;margin:32px 0;">
            <a href="{safe_url}"
               style="
                   display:inline-block;
                   padding:15px 28px;
                   background:#b8f36b;
                   color:#111827;
                   text-decoration:none;
                   font-weight:700;
                   border-radius:8px;
                   font-size:15px;
               ">
                {safe_label}
            </a>
        </div>
        """

    expiry_html = ""

    if expiry_notice:
        expiry_html = f"""
        <p style="
            color:#fbbf24;
            font-size:13px;
            line-height:1.6;
            margin-top:24px;
        ">
            {escape(expiry_notice)}
        </p>
        """

    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{safe_heading} | {BRAND_NAME}</title>
</head>
<body style="
    margin:0;
    padding:0;
    background:#080d18;
    font-family:Arial,Helvetica,sans-serif;
    color:#f8fafc;
">
    <div style="
        max-width:600px;
        margin:40px auto;
        padding:20px;
    ">
        <div style="
            background:#111827;
            border:1px solid #273449;
            border-radius:16px;
            overflow:hidden;
        ">
            <div style="
                padding:32px 30px 24px;
                border-bottom:1px solid #273449;
            ">
                <div style="
                    color:#b8f36b;
                    font-size:25px;
                    font-weight:800;
                    letter-spacing:3px;
                ">
                    {BRAND_NAME}
                </div>

                <div style="
                    margin-top:8px;
                    color:#94a3b8;
                    font-size:11px;
                    letter-spacing:2px;
                    text-transform:uppercase;
                ">
                    {BRAND_TAGLINE}
                </div>
            </div>

            <div style="padding:36px 30px;">
                <h1 style="
                    margin:0 0 18px;
                    color:#f8fafc;
                    font-size:25px;
                    line-height:1.3;
                ">
                    {safe_heading}
                </h1>

                <p style="
                    color:#cbd5e1;
                    font-size:15px;
                    line-height:1.8;
                ">
                    {safe_message}
                </p>

                {action_html}

                {expiry_html}

                <p style="
                    color:#94a3b8;
                    font-size:13px;
                    line-height:1.7;
                    margin-top:30px;
                ">
                    If you did not request this action, you can safely
                    ignore this email. If you are concerned about your
                    account, contact the NIORYX support team.
                </p>
            </div>

            <div style="
                padding:22px 30px;
                background:#0b1220;
                border-top:1px solid #273449;
                color:#64748b;
                font-size:11px;
                line-height:1.7;
            ">
                <strong style="color:#94a3b8;">{BRAND_NAME}</strong><br>
                {BRAND_TAGLINE}<br>
                Automated account-security notification.
            </div>
        </div>
    </div>
</body>
</html>
"""


def verification_email(verification_url: str) -> str:
    """Create the email-verification message."""

    return _email_layout(
        heading="Verify your email address",
        message=(
            "Welcome to NIORYX. Please verify your email address "
            "to activate your account and complete registration."
        ),
        action_label="Verify email address",
        action_url=verification_url,
        expiry_notice=(
            "This verification link expires in 30 minutes."
        ),
    )


def password_reset_email(reset_url: str) -> str:
    """Create the password-reset message."""

    return _email_layout(
        heading="Reset your password",
        message=(
            "We received a request to reset the password associated "
            "with your NIORYX account. Use the secure link below "
            "to choose a new password."
        ),
        action_label="Reset password",
        action_url=reset_url,
        expiry_notice=(
            "This password-reset link expires in 15 minutes. "
            "It can only be used once."
        ),
    )


def password_changed_email() -> str:
    """Create the password-change confirmation message."""

    return _email_layout(
        heading="Your password was changed",
        message=(
            "The password for your NIORYX account was successfully "
            "changed. If you made this change, no further action "
            "is needed."
        ),
    )
