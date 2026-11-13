
import re
import secrets
from pathlib import Path

env_path = Path(__file__).resolve().parent / ".env"

if not env_path.exists():
    raise SystemExit("ERROR: .env file was not found.")

content = env_path.read_text(encoding="utf-8")

pattern = re.compile(r"(?m)^JWT_SECRET_KEY=.*$")

if len(pattern.findall(content)) != 1:
    raise SystemExit(
        "ERROR: Expected exactly one JWT_SECRET_KEY entry in .env. "
        "No changes were made."
    )

new_secret = secrets.token_urlsafe(48)
updated_content = pattern.sub(
    lambda match: f"JWT_SECRET_KEY={new_secret}",
    content
)

env_path.write_text(updated_content, encoding="utf-8")

print("SUCCESS: JWT secret rotated.")
print("Previous access tokens are now invalid.")
print("The new secret was not displayed.")
