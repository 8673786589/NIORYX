import os
import getpass
from datetime import datetime, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from models.user import User
from auth.security import hash_password

url = os.environ.get("NIORYX_PRODUCTION_DATABASE_URL")

if not url:
    raise SystemExit("Production database URL is not set.")

if url.startswith("postgres://"):
    url = url.replace("postgres://", "postgresql+psycopg://", 1)
elif url.startswith("postgresql://"):
    url = url.replace("postgresql://", "postgresql+psycopg://", 1)

if "sqlite" in url.lower():
    raise SystemExit("Safety check failed: SQLite is not allowed.")

email = input("Account email: ").strip().lower()
password = getpass.getpass("Choose password (hidden): ")
confirm = getpass.getpass("Confirm password (hidden): ")

if password != confirm:
    raise SystemExit("Passwords do not match.")

if len(password) < 12:
    raise SystemExit("Password must be at least 12 characters.")

engine = create_engine(url)
Session = sessionmaker(bind=engine)
db = Session()

try:
    existing = db.query(User).filter(User.email == email).first()

    if existing:
        answer = input("Account exists. Reset and verify it? (yes/no): ").strip().lower()

        if answer != "yes":
            raise SystemExit("No changes made.")

        existing.password_hash = hash_password(password)
        existing.is_active = True
        existing.email_verified = True
        existing.email_verified_at = datetime.now(timezone.utc)
        existing.token_version += 1
    else:
        user = User(
            email=email,
            password_hash=hash_password(password),
            role="analyst",
            is_active=True,
            email_verified=True,
            email_verified_at=datetime.now(timezone.utc),
        )
        db.add(user)

    db.commit()
    print("SUCCESS: Production account is ready.")

except Exception:
    db.rollback()
    raise

finally:
    db.close()
    engine.dispose()
