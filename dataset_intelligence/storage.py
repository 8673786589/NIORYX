
from __future__ import annotations

import json
import os
import re
import shutil
import tempfile
from pathlib import Path
from uuid import uuid4


PROJECT_ROOT = Path(__file__).resolve().parent.parent

DATASET_STORAGE_ROOT = Path(
    os.getenv(
        "NIORYX_DATASET_STORAGE",
        str(PROJECT_ROOT / "data" / "datasets"),
    )
).resolve()

METADATA_FILENAME = "metadata.json"


def ensure_storage() -> Path:
    DATASET_STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
    return DATASET_STORAGE_ROOT


def generate_dataset_id() -> str:
    return f"ds_{uuid4().hex}"


def get_dataset_directory(dataset_id: str) -> Path:
    if not isinstance(dataset_id, str) or not re.fullmatch(
        r"ds_[a-f0-9]{32}", dataset_id
    ):
        raise ValueError("Invalid dataset ID.")

    root = ensure_storage()
    directory = (root / dataset_id).resolve()

    if directory.parent != root:
        raise ValueError("Invalid dataset directory.")

    return directory


def get_dataset_file(dataset_id: str) -> Path:
    return get_dataset_directory(dataset_id) / "dataset.csv"


def get_metadata_path(dataset_id: str) -> Path:
    return get_dataset_directory(dataset_id) / METADATA_FILENAME


def create_dataset_directory(dataset_id: str) -> Path:
    directory = get_dataset_directory(dataset_id)
    directory.mkdir(parents=False, exist_ok=False)
    return directory


def save_metadata(dataset_id: str, metadata: dict) -> None:
    directory = get_dataset_directory(dataset_id)

    if not directory.is_dir():
        raise FileNotFoundError("Dataset storage directory not found.")

    destination = get_metadata_path(dataset_id)

    fd, temporary_path = tempfile.mkstemp(
        prefix="metadata_",
        suffix=".tmp",
        dir=str(directory),
    )

    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(metadata, file, indent=2, ensure_ascii=False)

        os.replace(temporary_path, destination)

    except Exception:
        if os.path.exists(temporary_path):
            os.remove(temporary_path)
        raise


def load_metadata(dataset_id: str) -> dict | None:
    path = get_metadata_path(dataset_id)

    if not path.is_file():
        return None

    with path.open("r", encoding="utf-8") as file:
        metadata = json.load(file)

    if not isinstance(metadata, dict):
        raise ValueError("Dataset metadata is invalid.")

    return metadata


def list_stored_datasets() -> list[dict]:
    """Discover stored user datasets through their metadata files."""
    root = ensure_storage()
    datasets = []

    for directory in root.iterdir():
        if not directory.is_dir():
            continue

        if not re.fullmatch(r"ds_[a-f0-9]{32}", directory.name):
            continue

        try:
            metadata = load_metadata(directory.name)

            if metadata is not None:
                datasets.append(metadata)

        except (OSError, ValueError, json.JSONDecodeError):
            continue

    return datasets


def delete_dataset_storage(dataset_id: str) -> bool:
    directory = get_dataset_directory(dataset_id)

    if not directory.exists():
        return False

    shutil.rmtree(directory)
    return True
