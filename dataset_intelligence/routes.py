import logging
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException

from auth.dependencies import get_current_user, get_optional_user
from dataset_intelligence.builtin_datasets import list_builtin_datasets
from dataset_intelligence.paysim_adapter import process_paysim
from dataset_intelligence.paysim_summary import get_summary as get_paysim_summary
from dataset_intelligence.registry import (
    read_registry,
    upsert_dataset,
    get_dataset,
)
from dataset_intelligence.storage import list_stored_datasets
from dataset_intelligence.access_routes import router as access_router
from dataset_intelligence.upload_routes import router as upload_router


logger = logging.getLogger("nioryx.dataset_intelligence")

# No router-wide login requirement: built-in datasets are public (read-only).
# Each route below declares its own access rule; the upload router keeps its
# own router-wide login requirement.
router = APIRouter(
    prefix="/api/v1/datasets",
    tags=["Dataset Intelligence"],
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent

PAYSIM_SOURCE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "paysim"
    / "PS_20174392719_1491204439457_log.csv"
)

PAYSIM_OUTPUT = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "paysim"
    / "transactions.csv"
)


def utc_now():
    return datetime.now(timezone.utc).isoformat()


def get_user_identifier(user):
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


# --------------------------------------------------
# DATASET LIBRARY
# --------------------------------------------------

@router.get("")
def list_datasets(user=Depends(get_optional_user)):
    # Anonymous visitors see built-in datasets only.
    owner_id = get_user_identifier(user) if user is not None else None

    registry = read_registry()

    builtin_datasets = list_builtin_datasets()

    registered_datasets = {
        dataset.get("dataset_id"): dataset
        for dataset in registry
        if dataset.get("dataset_id")
    }

    # Merge registered processing information with built-ins.
    for dataset in builtin_datasets:
        registered = registered_datasets.get(
            dataset["dataset_id"]
        )

        if registered:
            dataset.update(registered)

        dataset["source"] = "builtin"

    # Preserve private, user-uploaded datasets.
    stored_datasets = list_stored_datasets()

    owned_datasets = [
        dataset
        for dataset in stored_datasets
        if owner_id is not None and dataset.get("owner_id") == owner_id
    ]

    # Built-in datasets appear first, followed by user uploads.
    return {
        "success": True,
        "datasets": builtin_datasets + owned_datasets,
    }


# --------------------------------------------------
# PAYSIM STATUS
# --------------------------------------------------

@router.get("/paysim/status", dependencies=[Depends(get_current_user)])
def paysim_status():
    entry = get_dataset("paysim")

    if entry is None:
        return {
            "success": True,
            "dataset_id": "paysim",
            "status": "not_imported",
        }

    return {
        "success": True,
        "dataset": entry,
    }


# --------------------------------------------------
# PAYSIM IMPORT
# --------------------------------------------------

@router.post("/paysim/import", dependencies=[Depends(get_current_user)])
def import_paysim():
    existing = get_dataset("paysim")

    if existing and existing.get("status") == "processing":
        raise HTTPException(
            status_code=409,
            detail="PaySim import is already marked as processing.",
        )

    if not PAYSIM_SOURCE.exists():
        raise HTTPException(
            status_code=404,
            detail="PaySim source file is not available on this server.",
        )

    entry = {
        "dataset_id": "paysim",
        "name": "PaySim",
        "source": "builtin",
        "status": "processing",
        "started_at": utc_now(),
        "updated_at": utc_now(),
        "records": None,
        "fraud_records": None,
        "flagged_records": None,
        "error": None,
    }

    upsert_dataset(entry)

    try:
        result = process_paysim(
            source_path=PAYSIM_SOURCE,
            destination_path=PAYSIM_OUTPUT,
        )

        entry.update({
            "status": "completed",
            "updated_at": utc_now(),
            "records": result["total_rows"],
            "fraud_records": result["fraud_rows"],
            "flagged_records": result["flagged_rows"],
            "total_amount": result["total_amount"],
            "minimum_amount": result["minimum_amount"],
            "maximum_amount": result["maximum_amount"],
            "processed_file": (
                "data/processed/paysim/transactions.csv"
            ),
        })

        upsert_dataset(entry)

        return {
            "success": True,
            "message": "PaySim dataset imported successfully.",
            "dataset": entry,
        }

    except Exception as exc:
        logger.exception("PaySim dataset import failed")

        entry.update({
            "status": "failed",
            "updated_at": utc_now(),
            "error": str(exc)[:500],
        })

        upsert_dataset(entry)

        raise HTTPException(
            status_code=500,
            detail="PaySim dataset import failed.",
        ) from exc


# --------------------------------------------------
# PAYSIM WHOLE-FILE SUMMARY (public, read-only)
# --------------------------------------------------

@router.get("/paysim/summary")
def paysim_summary():
    # Plain `def` so FastAPI runs it in a worker thread; the first call
    # reads the full CSV (slow), later calls read the JSON cache (fast).
    summary = get_paysim_summary()

    if summary is None:
        raise HTTPException(
            status_code=404,
            detail="PaySim source file is not available on this server.",
        )

    return {"success": True, "summary": summary}


# --------------------------------------------------
# DATASET ROUTES
# --------------------------------------------------

router.include_router(upload_router)
router.include_router(access_router)