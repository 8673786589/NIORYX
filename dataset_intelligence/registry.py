
import json
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
REGISTRY_PATH = PROJECT_ROOT / "data" / "processed" / "registry.json"


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def read_registry():
    if not REGISTRY_PATH.exists():
        return []

    try:
        with REGISTRY_PATH.open(
            "r",
            encoding="utf-8"
        ) as file:
            data = json.load(file)

        if not isinstance(data, list):
            raise ValueError("Registry format is invalid.")

        return data

    except (json.JSONDecodeError, OSError) as exc:
        raise RuntimeError(
            "Dataset registry could not be read."
        ) from exc


def write_registry(entries):
    REGISTRY_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    fd, temp_path = tempfile.mkstemp(
        dir=REGISTRY_PATH.parent,
        suffix=".tmp"
    )

    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(
                entries,
                file,
                indent=2
            )

        os.replace(temp_path, REGISTRY_PATH)

    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


def get_dataset(dataset_id):
    entries = read_registry()

    for entry in entries:
        if entry.get("dataset_id") == dataset_id:
            return entry

    return None


def upsert_dataset(entry):
    entries = read_registry()

    for index, existing in enumerate(entries):
        if existing.get("dataset_id") == entry["dataset_id"]:
            entries[index] = entry
            write_registry(entries)
            return entry

    entries.append(entry)
    write_registry(entries)

    return entry
