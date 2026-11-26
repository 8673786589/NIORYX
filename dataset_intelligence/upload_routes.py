from __future__ import annotations

import csv
import hashlib
import os
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from auth.dependencies import get_current_user
from dataset_intelligence.storage import (
    create_dataset_directory,
    delete_dataset_storage,
    generate_dataset_id,
    get_dataset_file,
    save_metadata,
)

router = APIRouter(
    prefix="",
    tags=["Dataset Intelligence"],
    dependencies=[Depends(get_current_user)],
)

MAX_UPLOAD_SIZE = 100 * 1024 * 1024


def _get_user_identifier(user) -> str:
    if isinstance(user, dict):
        identifier = (
            user.get("id")
            or user.get("user_id")
            or user.get("sub")
            or user.get("email")
        )
    else:
        identifier = (
            getattr(user, "id", None)
            or getattr(user, "user_id", None)
            or getattr(user, "sub", None)
            or getattr(user, "email", None)
        )

    if identifier is None:
        raise HTTPException(
            status_code=401,
            detail="Unable to identify authenticated account.",
        )

    return str(identifier)


def _validate_csv(path: Path) -> dict:
    """Validate CSV structure and calculate basic dataset statistics."""

    try:
        with path.open("r", encoding="utf-8-sig", newline="") as file:
            reader = csv.reader(file)

            # Ignore leading blank lines before the CSV header.
            headers = None

            for row in reader:
                if row and any(value.strip() for value in row):
                    headers = row
                    break

            if headers is None:
                raise HTTPException(
                    status_code=400,
                    detail="CSV file is empty or contains no header.",
                )

            headers = [header.strip() for header in headers]

            if any(not header for header in headers):
                raise HTTPException(
                    status_code=400,
                    detail="CSV contains empty column names.",
                )

            if len(headers) != len(set(headers)):
                raise HTTPException(
                    status_code=400,
                    detail="CSV contains duplicate column names.",
                )

            row_count = 0

            for row in reader:
                # Ignore completely blank lines.
                if not row or not any(value.strip() for value in row):
                    continue

                if len(row) != len(headers):
                    raise HTTPException(
                        status_code=400,
                        detail=f"Malformed CSV row detected at row {row_count + 2}.",
                    )

                row_count += 1

                if row_count > 5_000_000:
                    raise HTTPException(
                        status_code=400,
                        detail="Dataset exceeds the maximum row limit.",
                    )

            if row_count == 0:
                raise HTTPException(
                    status_code=400,
                    detail="CSV contains headers but no data rows.",
                )

            return {
                "columns": headers,
                "row_count": row_count,
            }

    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="CSV must use UTF-8 encoding.",
        )

@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    user=Depends(get_current_user),
):
    filename = Path(file.filename or "").name

    if not filename or not filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are accepted.",
        )

    dataset_id = generate_dataset_id()
    temp_file = None
    dataset_directory = None

    try:
        # Read the uploaded file directly and verify the received bytes.
        uploaded_bytes = await file.read()

        if not uploaded_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file contains no data.",
            )

        if len(uploaded_bytes) > MAX_UPLOAD_SIZE:
            raise HTTPException(
                status_code=413,
                detail="Upload exceeds the 100 MB limit.",
            )

        # Write received bytes into a temporary CSV file.
        temp_fd, temp_path = tempfile.mkstemp(
            prefix="nioryx_upload_",
            suffix=".csv",
        )

        temp_file = Path(temp_path)

        with os.fdopen(temp_fd, "wb") as destination:
            destination.write(uploaded_bytes)

        # Validate the actual file written to disk.
        debug_bytes = temp_file.read_bytes()
        print("NIORYX UPLOAD DEBUG | bytes:", len(debug_bytes))
        print("NIORYX UPLOAD DEBUG | preview:", repr(debug_bytes[:200]))
        validation = _validate_csv(temp_file)

        # Create isolated storage for this dataset.
        dataset_directory = create_dataset_directory(dataset_id)
        stored_file = get_dataset_file(dataset_id)

        stored_file.write_bytes(uploaded_bytes)

        # Calculate SHA-256 checksum.
        digest = hashlib.sha256(uploaded_bytes).hexdigest()

        metadata = {
            "dataset_id": dataset_id,
            "name": filename,
            "source": "user_upload",
            "status": "completed",
            "owner_id": _get_user_identifier(user),
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "file_size_bytes": len(uploaded_bytes),
            "sha256": digest,
            "row_count": validation["row_count"],
            "column_count": len(validation["columns"]),
            "columns": validation["columns"],
            "storage_file": "dataset.csv",
        }

        save_metadata(dataset_id, metadata)

        return {
            "success": True,
            "message": "Dataset uploaded successfully.",
            "dataset": metadata,
        }

    except HTTPException:
        if dataset_directory is not None:
            delete_dataset_storage(dataset_id)
        raise

    except Exception as exc:
        if dataset_directory is not None:
            delete_dataset_storage(dataset_id)

        raise HTTPException(
            status_code=500,
            detail=f"Dataset upload failed: {str(exc)}",
        ) from exc

    finally:
        if temp_file is not None and temp_file.exists():
            temp_file.unlink()

        await file.close()