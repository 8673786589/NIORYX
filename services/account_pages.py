
from fastapi.responses import HTMLResponse


PAGE_HEADERS = {
    "Cache-Control": "no-store, max-age=0",
    "Pragma": "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": (
        "default-src 'none'; "
        "script-src 'unsafe-inline'; "
        "style-src 'unsafe-inline'; "
        "connect-src 'self'; "
        "form-action 'none'; "
        "base-uri 'none'; "
        "frame-ancestors 'none'"
    ),
}


def _page_response(content: str) -> HTMLResponse:
    """Return a security-hardened NIORYX account page."""

    return HTMLResponse(
        content=content,
        headers=PAGE_HEADERS,
    )


def verification_page() -> HTMLResponse:
    """Display the email-verification page."""

    html = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="referrer" content="no-referrer">
    <title>Verify Email | NIORYX</title>
    <style>
        * { box-sizing: border-box; }

        body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 24px;
            background: #080d18;
            color: #f8fafc;
            font-family: Arial, Helvetica, sans-serif;
        }

        .panel {
            width: 100%;
            max-width: 460px;
            padding: 40px 32px;
            background: #111827;
            border: 1px solid #273449;
            border-radius: 18px;
            text-align: center;
        }

        .brand {
            color: #b8f36b;
            font-size: 28px;
            font-weight: 800;
            letter-spacing: 4px;
        }

        .tagline {
            margin-top: 9px;
            color: #94a3b8;
            font-size: 11px;
            letter-spacing: 2px;
            text-transform: uppercase;
        }

        h1 {
            margin-top: 36px;
            font-size: 25px;
        }

        p {
            color: #cbd5e1;
            line-height: 1.7;
        }

        button {
            width: 100%;
            margin-top: 20px;
            padding: 15px;
            border: 0;
            border-radius: 8px;
            background: #b8f36b;
            color: #111827;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
        }

        button:disabled {
            cursor: not-allowed;
            opacity: 0.6;
        }

        #message {
            margin-top: 20px;
            overflow-wrap: anywhere;
        }
    </style>
</head>
<body>
    <main class="panel">
        <div class="brand">NIORYX</div>
        <div class="tagline">Financial Fraud Intelligence</div>

        <h1>Verify your email</h1>

        <p>
            Confirm that you own this email address to complete
            your NIORYX account registration.
        </p>

        <button id="verifyButton" type="button">
            Verify email address
        </button>

        <p id="message" role="status" aria-live="polite">
            Waiting for verification.
        </p>
    </main>

    <script>
        const button = document.getElementById("verifyButton");
        const message = document.getElementById("message");

        function getTokenFromFragment() {
            const fragment = new URLSearchParams(
                window.location.hash.slice(1)
            );

            const token = fragment.get("token");

            window.history.replaceState(
                null,
                "",
                window.location.pathname
            );

            return token;
        }

        const token = getTokenFromFragment();

        button.addEventListener("click", async () => {
            if (!token) {
                message.textContent =
                    "Verification link is missing or invalid.";
                button.disabled = true;
                return;
            }

            button.disabled = true;
            message.textContent = "Verifying your email...";

            try {
                const response = await fetch(
                    "/auth/verify-email/confirm",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({ token })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "Verification could not be completed."
                    );
                }

                message.textContent =
                    data.message || "Your email has been verified.";

                button.textContent = "Email verified";
            } catch (error) {
                message.textContent = error.message;
                button.disabled = false;
            }
        });
    </script>
</body>
</html>"""

    return _page_response(html)


def password_reset_page() -> HTMLResponse:
    """Display the password-reset page."""

    html = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="referrer" content="no-referrer">
    <title>Reset Password | NIORYX</title>
    <style>
        * { box-sizing: border-box; }

        body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            padding: 24px;
            background: #080d18;
            color: #f8fafc;
            font-family: Arial, Helvetica, sans-serif;
        }

        .panel {
            width: 100%;
            max-width: 460px;
            padding: 40px 32px;
            background: #111827;
            border: 1px solid #273449;
            border-radius: 18px;
        }

        .brand {
            color: #b8f36b;
            font-size: 28px;
            font-weight: 800;
            letter-spacing: 4px;
            text-align: center;
        }

        .tagline {
            margin-top: 9px;
            color: #94a3b8;
            font-size: 11px;
            letter-spacing: 2px;
            text-align: center;
            text-transform: uppercase;
        }

        h1 {
            margin-top: 36px;
            text-align: center;
            font-size: 25px;
        }

        p {
            color: #cbd5e1;
            line-height: 1.7;
        }

        label {
            display: block;
            margin-top: 20px;
            color: #cbd5e1;
            font-size: 14px;
        }

        input {
            width: 100%;
            margin-top: 9px;
            padding: 14px;
            border: 1px solid #475569;
            border-radius: 8px;
            background: #080d18;
            color: #f8fafc;
            font-size: 15px;
        }

        button {
            width: 100%;
            margin-top: 26px;
            padding: 15px;
            border: 0;
            border-radius: 8px;
            background: #b8f36b;
            color: #111827;
            font-size: 15px;
            font-weight: 700;
            cursor: pointer;
        }

        button:disabled {
            cursor: not-allowed;
            opacity: 0.6;
        }

        #message {
            margin-top: 20px;
            overflow-wrap: anywhere;
        }
    </style>
</head>
<body>
    <main class="panel">
        <div class="brand">NIORYX</div>
        <div class="tagline">Financial Fraud Intelligence</div>

        <h1>Reset your password</h1>

        <p>
            Choose a new password for your NIORYX account.
            Use at least 12 characters.
        </p>

        <form id="resetForm">
            <label for="newPassword">New password</label>
            <input
                id="newPassword"
                type="password"
                minlength="12"
                maxlength="128"
                autocomplete="new-password"
                required
            >

            <label for="confirmPassword">Confirm new password</label>
            <input
                id="confirmPassword"
                type="password"
                minlength="12"
                maxlength="128"
                autocomplete="new-password"
                required
            >

            <button id="resetButton" type="submit">
                Update password
            </button>
        </form>

        <p id="message" role="status" aria-live="polite">
            Enter your new password.
        </p>
    </main>

    <script>
        const form = document.getElementById("resetForm");
        const button = document.getElementById("resetButton");
        const message = document.getElementById("message");

        function getTokenFromFragment() {
            const fragment = new URLSearchParams(
                window.location.hash.slice(1)
            );

            const token = fragment.get("token");

            window.history.replaceState(
                null,
                "",
                window.location.pathname
            );

            return token;
        }

        const token = getTokenFromFragment();

        form.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (!token) {
                message.textContent =
                    "Password-reset link is missing or invalid.";
                button.disabled = true;
                return;
            }

            const newPassword =
                document.getElementById("newPassword").value;

            const confirmPassword =
                document.getElementById("confirmPassword").value;

            if (newPassword !== confirmPassword) {
                message.textContent = "Passwords do not match.";
                return;
            }

            if (newPassword.length < 12) {
                message.textContent =
                    "Password must contain at least 12 characters.";
                return;
            }

            button.disabled = true;
            message.textContent = "Updating your password...";

            try {
                const response = await fetch(
                    "/auth/reset-password/confirm",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            token,
                            new_password: newPassword
                        })
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.detail || "Password reset could not be completed."
                    );
                }

                form.reset();
                message.textContent =
                    data.message || "Your password has been updated.";

                button.textContent = "Password updated";
            } catch (error) {
                message.textContent = error.message;
                button.disabled = false;
            }
        });
    </script>
</body>
</html>"""

    return _page_response(html)
