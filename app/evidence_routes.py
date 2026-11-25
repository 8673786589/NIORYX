
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
    status,
)
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from database.connection import get_db
from models.user import User
from auth.dependencies import get_current_user

from app.evidence_schemas import EvidenceResponse

from services.evidence_service import (
    upload_evidence,
    get_evidence_for_investigation,
    get_evidence_by_id,
    verify_evidence_integrity,
    delete_evidence,
)


router = APIRouter(
    prefix="/api/v1/evidence",
    tags=["Evidence Centre"],
)


@router.post(
    "",
    response_model=EvidenceResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_evidence_endpoint(
    investigation_id: str = Form(...),
    title: str = Form(...),
    description: str = Form(""),
    evidence_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return await upload_evidence(
            db,
            investigation_id,
            title,
            description,
            evidence_type,
            file,
            current_user,
        )
    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.get(
    "",
    response_model=list[EvidenceResponse],
)
def list_evidence_endpoint(
    investigation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return get_evidence_for_investigation(
            db,
            investigation_id,
            current_user,
        )
    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error


@router.get("/{evidence_id}")
def get_evidence_file_endpoint(
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        evidence = get_evidence_by_id(
            db,
            evidence_id,
            current_user,
        )

        if evidence is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Evidence not found.",
            )

        if not verify_evidence_integrity(evidence):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Evidence integrity verification failed.",
            )

        file_path = Path(evidence.file_path).resolve()

        return FileResponse(
            path=file_path,
            media_type=evidence.content_type,
            filename=evidence.file_name,
        )

    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error


@router.delete(
    "/{evidence_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_evidence_endpoint(
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        deleted = delete_evidence(
            db,
            evidence_id,
            current_user,
        )

        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Evidence not found.",
            )

        return None

    except PermissionError as error:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error
