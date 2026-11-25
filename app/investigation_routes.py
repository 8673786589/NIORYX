
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database.connection import get_db
from models.user import User
from auth.dependencies import get_current_user

from app.investigation_schemas import (
    InvestigationCreate,
    InvestigationUpdate,
    InvestigationResponse,
)

from services.investigation_service import (
    create_investigation,
    get_investigations,
    get_investigation_by_id,
    update_investigation,
    delete_investigation,
)


router = APIRouter(
    prefix="/api/v1/investigations",
    tags=["Investigations"],
)


def handle_service_error(error: Exception):
    if isinstance(error, PermissionError):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error),
        ) from error

    raise error


@router.post(
    "",
    response_model=InvestigationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_investigation_endpoint(
    data: InvestigationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return create_investigation(db, data, current_user)
    except PermissionError as error:
        handle_service_error(error)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error


@router.get(
    "",
    response_model=list[InvestigationResponse],
)
def list_investigations_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_investigations(db, current_user)


@router.get(
    "/{investigation_id}",
    response_model=InvestigationResponse,
)
def get_investigation_endpoint(
    investigation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        investigation = get_investigation_by_id(
            db,
            investigation_id,
            current_user,
        )

        if investigation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Investigation not found.",
            )

        return investigation

    except PermissionError as error:
        handle_service_error(error)


@router.patch(
    "/{investigation_id}",
    response_model=InvestigationResponse,
)
def update_investigation_endpoint(
    investigation_id: str,
    data: InvestigationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        investigation = update_investigation(
            db,
            investigation_id,
            data,
            current_user,
        )

        if investigation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Investigation not found.",
            )

        return investigation

    except PermissionError as error:
        handle_service_error(error)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error


@router.delete(
    "/{investigation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_investigation_endpoint(
    investigation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        deleted = delete_investigation(
            db,
            investigation_id,
            current_user,
        )

        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Investigation not found.",
            )

        return None

    except PermissionError as error:
        handle_service_error(error)
