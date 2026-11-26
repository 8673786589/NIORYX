
import logging
from datetime import datetime, timezone
from pathlib import Path
from dataset_intelligence.access_routes import router as access_router

from fastapi import APIRouter, Depends, HTTPException

from auth.dependencies import get_current_user
from dataset_intelligence.paysim_adapter import process_paysim
from dataset_intelligence.registry import (
    read_registry,
    upsert_dataset,
    get_dataset,
)
from dataset_intelligence.storage import list_stored_datasets
from dataset_intelligence.upload_routes import router as upload_router


logger = logging.getLogger("nioryx.dataset_intelligence")

router = APIRouter(
    prefix="/api/v1/datasets",
    tags=["Dataset Intelligence"],
    dependencies=[Depends(get_current_user)],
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


def get_user_identifier(user) -> str:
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


@router.get("")
def list_datasets(user=Depends(get_current_user)):
    """List built-in datasets and datasets owned by the current user."""

    owner_id = get_user_identifier(user)

    registry_datasets = read_registry()

    # Built-in datasets remain visible to authenticated users.
    built_in_datasets = [
        entry
        for entry in registry_datasets
        if entry.get("dataset_id") == "paysim"
    ]

    # User-uploaded datasets are visible only to their owners.
    stored_datasets = [
        entry
        for entry in list_stored_datasets()
        if entry.get("owner_id") == owner_id
    ]

    datasets = built_in_datasets + stored_datasets

    return {
        "success": True,
        "datasets": datasets,
    }


@router.get("/paysim/status")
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


@router.post("/paysim/import")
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
            detail=(
                "PaySim source file is not available "
                "on this server."
            ),
        )

    entry = {
        "dataset_id": "paysim",
        "name": "PaySim",
        "source": "Public synthetic mobile-money dataset",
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


router.include_router(upload_router)
router.include_router(access_router)
