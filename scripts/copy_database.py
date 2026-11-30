r"""Copy every table and row from one Postgres database to another.

Used to move NIORYX from Render's free Postgres (expires) to Neon (free).
The target must be EMPTY. Nothing is deleted from the source.

Run from the NIORYX folder, in PowerShell. The URLs are read from
environment variables so they never appear in files or git:

    $env:SOURCE_DATABASE_URL = "<Render External Database URL>"
    $env:TARGET_DATABASE_URL = "<Neon connection string>"
    .\.venv\Scripts\python.exe scripts\copy_database.py

The script prints table names and row counts only, never the URLs.
"""

import os
import sys

from sqlalchemy import MetaData, create_engine, func, inspect, select, text


def normalise(url: str) -> str:
    url = url.strip().strip('"').strip("'")
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


def main() -> int:
    src_url = os.getenv("SOURCE_DATABASE_URL", "")
    dst_url = os.getenv("TARGET_DATABASE_URL", "")
    if not src_url or not dst_url:
        print("Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL first (see the top of this file).")
        return 1
    if normalise(src_url) == normalise(dst_url):
        print("Source and target are the same database. Stopping.")
        return 1

    source = create_engine(normalise(src_url), pool_pre_ping=True)
    target = create_engine(normalise(dst_url), pool_pre_ping=True)

    existing = inspect(target).get_table_names()
    if existing:
        print(f"Target is not empty (has {len(existing)} tables). Stopping, so nothing is overwritten.")
        return 1

    # 1. Read the table definitions from the source and create them on the target.
    meta = MetaData()
    meta.reflect(bind=source)
    meta.create_all(bind=target)
    print(f"Created {len(meta.tables)} tables on the target.")

    # 2. Copy rows, parents before children (foreign keys), in chunks.
    total = 0
    with source.connect() as src, target.begin() as dst:
        for table in meta.sorted_tables:
            rows = [dict(r._mapping) for r in src.execute(select(table))]
            for i in range(0, len(rows), 1000):
                dst.execute(table.insert(), rows[i : i + 1000])
            total += len(rows)
            print(f"  {table.name}: {len(rows)} rows")

        # 3. Auto-number counters: continue after the copied ids.
        for table in meta.sorted_tables:
            for column in table.primary_key.columns:
                seq = dst.execute(
                    text("SELECT pg_get_serial_sequence(:t, :c)"),
                    {"t": table.name, "c": column.name},
                ).scalar()
                if seq:
                    dst.execute(
                        text(f"SELECT setval(:s, COALESCE((SELECT MAX({column.name}) FROM {table.name}), 0) + 1, false)"),
                        {"s": seq},
                    )

    # 4. Check: same row count in every table.
    problems = 0
    with source.connect() as src, target.connect() as dst:
        for table in meta.sorted_tables:
            a = src.execute(select(func.count()).select_from(table)).scalar()
            b = dst.execute(select(func.count()).select_from(table)).scalar()
            if a != b:
                problems += 1
                print(f"  MISMATCH {table.name}: source {a}, target {b}")

    if problems:
        print(f"Finished with {problems} mismatched tables. Do not switch yet; send these lines for help.")
        return 1
    print(f"Done: {total} rows copied, every table matches. You can switch DATABASE_URL to the target now.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
