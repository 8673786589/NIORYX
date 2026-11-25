
import hashlib
import os
import uuid

from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from models.evidence import Evidence
from models.investigation import Investigation
from models.user import User


EVIDENCE_STORAGE_DIR = Path(
    os.getenv("EVIDENCE_STORAGE_DIR", "private_evidence")
).resolve()

MAX_FILE_SIZE = 10 * 1024 * 1024

ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


def verify_investigation_access(
    db: Session,
    investigation_id: str,
    current_user: User,
) -> Investigation:
    investigation = (
        db.query(Investigation)
        .filter(
            Investigation.investigation_id == investigation_id
        )
        .first()
    )

    if investigation is None:
        raise ValueError("Investigation not found.")

    if (
        current_user.role != "admin"
        and investigation.created_by != current_user.user_id
    ):
        raise PermissionError(
            "You are not authorized to access this investigation."
        )

    return investigation


def calculate_sha256(file_path: Path) -> str:
    digest = hashlib.sha256()

    with file_path.open("rb") as file:
        for chunk in iter(lambda: file.read(8192), b""):
            digest.update(chunk)

    return digest.hexdigest()


async def upload_evidence(
    db: Session,
    investigation_id: str,
    title: str,
    description: str,
    evidence_type: str,
    upload: UploadFile,
    current_user: User,
) -> Evidence:
    verify_investigation_access(
        db,
        investigation_id,
        current_user,
    )

    if evidence_type not in {
        "TRANSACTION_RECORD",
        "DOCUMENT",
        "IMAGE",
        "VIDEO",
        "OTHER",
    }:
        raise ValueError("Unsupported evidence type.")

    if upload.content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError("Unsupported file content type.")

    if not title.strip():
        raise ValueError("Evidence title is required.")

    if not upload.filename:
        raise ValueError("A filename is required.")

    EVIDENCE_STORAGE_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    stored_name = f"{uuid.uuid4().hex}"
    file_path = EVIDENCE_STORAGE_DIR / stored_name

    digest = hashlib.sha256()
    file_size = 0

    try:
        with file_path.open("xb") as destination:
            while True:
                chunk = await upload.read(8192)

                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > MAX_FILE_SIZE:
                    raise ValueError(
                        "Maximum evidence file size is 10 MB."
                    )

                digest.update(chunk)
                destination.write(chunk)

        if file_size == 0:
            raise ValueError("Empty files cannot be uploaded.")

        evidence = Evidence(
            evidence_id=str(uuid.uuid4()),
            investigation_id=investigation_id,
            title=title.strip(),
            description=description.strip(),
            evidence_type=evidence_type,
            file_name=Path(upload.filename).name,
            stored_file_name=stored_name,
            file_path=str(file_path),
            file_size=file_size,
            content_type=upload.content_type,
            uploaded_by=current_user.user_id,
            checksum=digest.hexdigest(),
        )

        db.add(evidence)
        db.commit()
        db.refresh(evidence)

        return evidence

    except Exception:
        db.rollback()
        file_path.unlink(missing_ok=True)
        raise

    finally:
        await upload.close()


def get_evidence_for_investigation(
    db: Session,
    investigation_id: str,
    current_user: User,
) -> list[Evidence]:
    verify_investigation_access(
        db,
        investigation_id,
        current_user,
    )

    return (
        db.query(Evidence)
        .filter(
            Evidence.investigation_id == investigation_id
        )
        .order_by(Evidence.uploaded_at.desc())
        .all()
    )


def get_evidence_by_id(
    db: Session,
    evidence_id: str,
    current_user: User,
) -> Evidence | None:
    evidence = (
        db.query(Evidence)
        .filter(Evidence.evidence_id == evidence_id)
        .first()
    )

    if evidence is None:
        return None

    verify_investigation_access(
        db,
        evidence.investigation_id,
        current_user,
    )

    return evidence


def verify_evidence_integrity(
    evidence: Evidence,
) -> bool:
    file_path = Path(evidence.file_path).resolve()

    if not file_path.is_relative_to(EVIDENCE_STORAGE_DIR):
        return False

    if not file_path.is_file():
        return False

    return calculate_sha256(file_path) == evidence.checksum


def delete_evidence(
    db: Session,
    evidence_id: str,
    current_user: User,
) -> bool:
    evidence = get_evidence_by_id(
        db,
        evidence_id,
        current_user,
    )

    if evidence is None:
        return False

    if current_user.role != "admin":
        raise PermissionError(
            "Only administrators can delete evidence."
        )

    file_path = Path(evidence.file_path).resolve()

    if not file_path.is_relative_to(EVIDENCE_STORAGE_DIR):
        raise ValueError("Invalid evidence storage path.")

    try:
        db.delete(evidence)
        db.commit()
        file_path.unlink(missing_ok=True)
        return True

    except Exception:
        db.rollback()
        raise
