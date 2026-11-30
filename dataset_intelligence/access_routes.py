
from __future__ import annotations

import csv
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query

from auth.dependencies import get_current_user
from dataset_intelligence.storage import (
    get_dataset_file,
    load_metadata,
)
from dataset_intelligence.builtin_datasets import (
    get_builtin_details,
    get_builtin_file,
)

router = APIRouter(
    tags=["Dataset Intelligence"],
    dependencies=[Depends(get_current_user)],
)


def get_user_identifier(user: Any) -> str:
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


def get_owned_dataset(dataset_id: str, user: Any) -> dict:
    """Retrieve uploaded dataset metadata after ownership validation."""

    try:
        metadata = load_metadata(dataset_id)
    except (ValueError, OSError):
        metadata = None

    if metadata is None:
        raise HTTPException(
            status_code=404,
            detail="Dataset not found.",
        )

    if metadata.get("owner_id") != get_user_identifier(user):
        raise HTTPException(
            status_code=404,
            detail="Dataset not found.",
        )

    return metadata


@router.get("/{dataset_id}/details")
def dataset_details(
    dataset_id: str,
    user=Depends(get_current_user),
):
    # Built-in datasets
    builtin = get_builtin_details(dataset_id)

    if builtin is not None:
        return {
            "success": True,
            "dataset": builtin,
        }

    # User-uploaded datasets
    metadata = get_owned_dataset(dataset_id, user)

    return {
        "success": True,
        "dataset": metadata,
    }


@router.get("/{dataset_id}/transactions")
def dataset_transactions(
    dataset_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    search: str | None = Query(None, max_length=200),
    user=Depends(get_current_user),
):
    # Built-in dataset path
    builtin_file = get_builtin_file(dataset_id)

    if builtin_file is not None:
        matching_rows = []
        total_matches = 0
        start = (page - 1) * page_size
        end = start + page_size
        search_lower = (search or "").lower().strip()

        try:
            with builtin_file.open(
                "r",
                encoding="utf-8-sig",
                newline="",
            ) as file:
                reader = csv.reader(file)

                headers = next(reader, None)

                if not headers:
                    raise HTTPException(
                        status_code=422,
                        detail="Dataset contains no columns.",
                    )

                headers = [header.strip() for header in headers]

                for row in reader:
                    if not row or not any(
                        value.strip() for value in row
                    ):
                        continue

                    if len(row) != len(headers):
                        continue

                    transaction = dict(zip(headers, row))

                    if search_lower:
                        if not any(
                            search_lower in str(value).lower()
                            for value in transaction.values()
                        ):
                            continue

                    if start <= total_matches < end:
                        matching_rows.append(transaction)

                    total_matches += 1

        except HTTPException:
            raise

        except (OSError, csv.Error):
            raise HTTPException(
                status_code=500,
                detail="Unable to read built-in dataset transactions.",
            )

        return {
            "success": True,
            "dataset_id": dataset_id,
            "dataset_name": dataset_id,
            "page": page,
            "page_size": page_size,
            "total": total_matches,
            "total_pages": (
                (total_matches + page_size - 1) // page_size
            ),
            "transactions": matching_rows,
        }

    # User-uploaded dataset path
    metadata = get_owned_dataset(dataset_id, user)

    file_path = get_dataset_file(dataset_id)

    if not file_path.is_file():
        raise HTTPException(
            404,
            detail="Dataset file not found.",
        )

    matching_rows = []
    total_matches = 0

    try:
        with file_path.open(
            "r",
            encoding="utf-8-sig",
            newline="",
        ) as file:
            reader = csv.reader(file)

            headers = None

            for row in reader:
                if row and any(value.strip() for value in row):
                    headers = [value.strip() for value in row]
                    break

            if not headers:
                raise HTTPException(
                    status_code=422,
                    detail="Dataset contains no columns.",
                )

            start = (page - 1) * page_size
            end = start + page_size

            for row in reader:
                if not row or not any(value.strip() for value in row):
                    continue

                if len(row) != len(headers):
                    continue

                transaction = dict(zip(headers, row))

                if search:
                    search_lower = search.lower()

                    matches = any(
                        search_lower in str(value).lower()
                        for value in transaction.values()
                    )

                    if not matches:
                        continue

                if start <= total_matches < end:
                    matching_rows.append(transaction)

                total_matches += 1

    except HTTPException:
        raise

    except (OSError, csv.Error):
        raise HTTPException(
            status_code=500,
            detail="Unable to read dataset transactions.",
        )

    return {
        "success": True,
        "dataset_id": dataset_id,
        "dataset_name": metadata.get("name"),
        "page": page,
        "page_size": page_size,
        "total": total_matches,
        "total_pages": (
            (total_matches + page_size - 1) // page_size
        ),
        "transactions": matching_rows,
    }
