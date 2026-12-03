
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


# Load environment variables before configuring the database
load_dotenv()

# Unset OR empty → local SQLite file, so the project runs with zero setup.
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip() or "sqlite:///./nioryx.db"

# Hosted Postgres (Neon, Render, ...) hands out "postgres://" or
# "postgresql://" URLs; this app uses the psycopg 3 driver.
for prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len(prefix):]
        break


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
    if DATABASE_URL.startswith("sqlite")
    else {},
    # Serverless Postgres sleeps when idle and drops connections:
    # test each pooled connection before use instead of failing.
    pool_pre_ping=not DATABASE_URL.startswith("sqlite"),
)


SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


base = declarative_base()

# Shared SQLAlchemy Base for all NIORYX models.
Base = base


def create_tables():
    base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
