
from pathlib import Path
import math
import tempfile

import pandas as pd


PAYSIM_REQUIRED_COLUMNS = {
    "step",
    "type",
    "amount",
    "nameOrig",
    "nameDest",
    "isFraud",
    "isFlaggedFraud",
}

NORMALIZED_COLUMNS = [
    "transaction_id",
    "step",
    "transaction_type",
    "amount",
    "source_entity",
    "destination_entity",
    "is_fraud",
    "is_flagged_fraud",
    "source_dataset",
]


def validate_paysim_file(path: Path) -> dict:
    path = Path(path)

    if not path.exists() or not path.is_file():
        raise FileNotFoundError(
            "PaySim source file was not found."
        )

    if path.stat().st_size == 0:
        raise ValueError(
            "PaySim source file is empty."
        )

    try:
        header = pd.read_csv(
            path,
            nrows=0,
            on_bad_lines="error",
        )
    except Exception as exc:
        raise ValueError(
            "PaySim source file could not be read."
        ) from exc

    missing = PAYSIM_REQUIRED_COLUMNS - set(header.columns)

    if missing:
        raise ValueError(
            "PaySim file is missing required columns: "
            f"{sorted(missing)}"
        )

    duplicated_columns = header.columns[
        header.columns.duplicated()
    ].tolist()

    if duplicated_columns:
        raise ValueError(
            "PaySim file contains duplicated column names."
        )

    return {
        "columns": list(header.columns),
        "column_count": len(header.columns),
    }


def _validate_chunk(chunk: pd.DataFrame) -> pd.DataFrame:
    numeric_columns = [
        "step",
        "amount",
        "isFraud",
        "isFlaggedFraud",
    ]

    for column in numeric_columns:
        chunk[column] = pd.to_numeric(
            chunk[column],
            errors="coerce",
        )

    if chunk[numeric_columns].isna().any().any():
        raise ValueError(
            "PaySim contains missing or invalid numeric values."
        )

    for column in numeric_columns:
        if not chunk[column].map(math.isfinite).all():
            raise ValueError(
                f"PaySim contains non-finite values in {column}."
            )

    if (chunk["step"] < 0).any():
        raise ValueError(
            "PaySim contains negative step values."
        )

    if not (chunk["step"] % 1 == 0).all():
        raise ValueError(
            "PaySim contains non-integer step values."
        )

    if (chunk["amount"] < 0).any():
        raise ValueError(
            "PaySim contains negative transaction amounts."
        )

    if not (chunk["isFraud"] % 1 == 0).all():
        raise ValueError(
            "PaySim contains non-integer fraud labels."
        )

    if not (chunk["isFlaggedFraud"] % 1 == 0).all():
        raise ValueError(
            "PaySim contains non-integer flagged-fraud labels."
        )

    if not chunk["isFraud"].isin([0, 1]).all():
        raise ValueError(
            "Invalid fraud labels detected."
        )

    if not chunk["isFlaggedFraud"].isin([0, 1]).all():
        raise ValueError(
            "Invalid flagged-fraud labels detected."
        )

    text_columns = [
        "type",
        "nameOrig",
        "nameDest",
    ]

    for column in text_columns:
        if chunk[column].isna().any():
            raise ValueError(
                f"PaySim contains missing values in {column}."
            )

        if chunk[column].astype(str).str.strip().eq("").any():
            raise ValueError(
                f"PaySim contains empty values in {column}."
            )

    chunk["step"] = chunk["step"].astype("int64")
    chunk["isFraud"] = chunk["isFraud"].astype("int8")
    chunk["isFlaggedFraud"] = (
        chunk["isFlaggedFraud"].astype("int8")
    )

    return chunk


def process_paysim(
    source_path: Path,
    destination_path: Path,
    chunk_size: int = 100_000,
) -> dict:
    source_path = Path(source_path)
    destination_path = Path(destination_path)

    if (
        isinstance(chunk_size, bool)
        or not isinstance(chunk_size, int)
        or chunk_size <= 0
    ):
        raise ValueError(
            "Chunk size must be a positive integer."
        )

    validate_paysim_file(source_path)

    if source_path.resolve() == destination_path.resolve():
        raise ValueError(
            "Source and destination files must be different."
        )

    destination_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    total_rows = 0
    fraud_rows = 0
    flagged_rows = 0
    total_amount = 0.0
    minimum_amount = None
    maximum_amount = None

    temporary_path = None

    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".tmp",
            prefix="paysim_",
            dir=destination_path.parent,
            delete=False,
            encoding="utf-8",
            newline="",
        ) as temporary_file:
            temporary_path = Path(temporary_file.name)

        write_header = True

        for chunk in pd.read_csv(
            source_path,
            chunksize=chunk_size,
            on_bad_lines="error",
        ):
            chunk = _validate_chunk(chunk)

            rows = len(chunk)

            if rows == 0:
                continue

            normalized = pd.DataFrame({
                "transaction_id": [
                    f"PAYSIM-{total_rows + i}"
                    for i in range(rows)
                ],
                "step": chunk["step"],
                "transaction_type": chunk["type"],
                "amount": chunk["amount"],
                "source_entity": chunk["nameOrig"],
                "destination_entity": chunk["nameDest"],
                "is_fraud": chunk["isFraud"],
                "is_flagged_fraud": (
                    chunk["isFlaggedFraud"]
                ),
                "source_dataset": "PaySim",
            })

            normalized = normalized[NORMALIZED_COLUMNS]

            normalized.to_csv(
                temporary_path,
                mode="w" if write_header else "a",
                header=write_header,
                index=False,
            )

            write_header = False

            fraud_count = int(chunk["isFraud"].sum())
            flagged_count = int(
                chunk["isFlaggedFraud"].sum()
            )

            chunk_sum = float(chunk["amount"].sum())

            total_rows += rows
            fraud_rows += fraud_count
            flagged_rows += flagged_count
            total_amount += chunk_sum

            chunk_min = float(chunk["amount"].min())
            chunk_max = float(chunk["amount"].max())

            minimum_amount = (
                chunk_min
                if minimum_amount is None
                else min(minimum_amount, chunk_min)
            )

            maximum_amount = (
                chunk_max
                if maximum_amount is None
                else max(maximum_amount, chunk_max)
            )

        if total_rows == 0:
            raise ValueError(
                "PaySim contains no transaction records."
            )

        if not math.isfinite(total_amount):
            raise ValueError(
                "PaySim total amount exceeds supported numeric limits."
            )

        temporary_path.replace(destination_path)

    except Exception:
        if (
            temporary_path is not None
            and temporary_path.exists()
        ):
            temporary_path.unlink()

        raise

    return {
        "total_rows": total_rows,
        "fraud_rows": fraud_rows,
        "flagged_rows": flagged_rows,
        "total_amount": total_amount,
        "minimum_amount": minimum_amount,
        "maximum_amount": maximum_amount,
        "processed_file": str(destination_path),
    }
