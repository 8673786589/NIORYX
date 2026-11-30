import json
from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent

BUILTIN_DATASETS = {
    "paysim": {
        "dataset_id": "paysim",
        "name": "PaySim",
        "description": "Synthetic mobile money transactions for fraud detection research.",
        "source": "builtin",
        "file": PROJECT_ROOT / "data/raw/paysim/PS_20174392719_1491204439457_log.csv",
        "priority": 1,
    },
    "credit_card_fraud": {
        "dataset_id": "credit_card_fraud",
        "name": "Credit Card Fraud",
        "description": "Anonymized credit card transactions used for fraud detection analysis.",
        "source": "builtin",
        "file": PROJECT_ROOT / "data/raw/credit_card/creditcard.csv",
        "priority": 2,
    },
    "banksim": {
        "dataset_id": "banksim",
        "name": "BankSim",
        "description": "Bank payment simulation dataset for fraud analysis.",
        "source": "builtin",
        "file": PROJECT_ROOT / "data/raw/banksim/bs140513_032310.csv",
        "priority": 3,
    },
    "banksim_network": {
        "dataset_id": "banksim_network",
        "name": "BankSim Network",
        "description": "Additional BankSim network dataset.",
        "source": "builtin",
        "file": PROJECT_ROOT / "data/raw/banksim/bsNET140513_032310.csv",
        "priority": 4,
    },
}


# Small committed copies (see scripts/build_bundled_data.py). Used when the
# full CSVs are not on this server, e.g. on free hosting.
BUNDLED_DIR = PROJECT_ROOT / "data" / "bundled"


def get_builtin_dataset(dataset_id: str):
    return BUILTIN_DATASETS.get(dataset_id)


def _resolve(dataset):
    """(path, is_sample): the full CSV if present, else the bundled sample."""
    if dataset["file"].is_file():
        return dataset["file"], False
    sample = BUNDLED_DIR / f"{dataset['dataset_id']}_sample.csv"
    if sample.is_file():
        return sample, True
    return dataset["file"], False


def is_sample(dataset_id: str) -> bool:
    dataset = get_builtin_dataset(dataset_id)
    return dataset is not None and _resolve(dataset)[1]


def full_row_count(dataset_id: str):
    """Rows in the FULL dataset, from the bundled meta file (None if unknown)."""
    meta = BUNDLED_DIR / f"{dataset_id}_meta.json"
    try:
        return int(json.loads(meta.read_text(encoding="utf-8"))["rows"])
    except (OSError, ValueError, KeyError):
        return None


def list_builtin_datasets():
    datasets = []

    for dataset in BUILTIN_DATASETS.values():
        file_path, sample = _resolve(dataset)
        exists = file_path.is_file()

        record = {
            key: value
            for key, value in dataset.items()
            if key != "file"
        }

        record["status"] = "available" if exists else "missing"
        record["available"] = exists
        record["sample"] = sample
        record["full_rows"] = full_row_count(dataset["dataset_id"])
        record["file_size_bytes"] = (
            file_path.stat().st_size if exists else 0
        )

        if exists:
            try:
                record["columns"] = list(
                    pd.read_csv(file_path, nrows=0).columns
                )
                record["column_count"] = len(record["columns"])
            except Exception:
                record["columns"] = []
                record["column_count"] = 0
        else:
            record["columns"] = []
            record["column_count"] = 0

        datasets.append(record)

    return datasets


def get_builtin_file(dataset_id: str):
    dataset = get_builtin_dataset(dataset_id)

    if dataset is None:
        return None

    file_path, _ = _resolve(dataset)

    if not file_path.is_file():
        return None

    return file_path


def get_builtin_details(dataset_id: str):
    dataset = get_builtin_dataset(dataset_id)

    if dataset is None:
        return None

    file_path = get_builtin_file(dataset_id)

    if file_path is None:
        return None

    try:
        columns = list(pd.read_csv(file_path, nrows=0).columns)
    except Exception:
        return None

    return {
        key: value
        for key, value in {
            **dataset,
            "status": "available",
            "available": True,
            "columns": columns,
            "column_count": len(columns),
            "file_size_bytes": file_path.stat().st_size,
            "sample": is_sample(dataset_id),
            "full_rows": full_row_count(dataset_id),
        }.items()
        if key != "file"
    }


def get_builtin_transactions(
    dataset_id: str,
    page: int = 1,
    page_size: int = 50,
    search: str = "",
):
    file_path = get_builtin_file(dataset_id)

    if file_path is None:
        return None

    total = 0
    matching_rows = []
    start = (page - 1) * page_size
    end = start + page_size
    search_lower = search.lower().strip()

    try:
        for chunk in pd.read_csv(
            file_path,
            chunksize=100_000,
        ):
            if search_lower:
                mask = chunk.astype(str).apply(
                    lambda column: column.str.lower().str.contains(
                        search_lower,
                        regex=False,
                        na=False,
                    )
                ).any(axis=1)

                chunk = chunk[mask]

            for row in chunk.to_dict(orient="records"):
                if start <= total < end:
                    matching_rows.append(row)

                total += 1

                if total >= end and not search_lower:
                    break

            if total >= end and not search_lower:
                break

    except Exception as exc:
        raise ValueError(
            "Unable to read built-in dataset."
        ) from exc

    return {
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size,
        "transactions": matching_rows,
    }
