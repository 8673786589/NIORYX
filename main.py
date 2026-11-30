from typing import Literal
import math
import os
import logging

from database.feature_initialization import initialize_feature_tables
from app.application_router import application_router

from dotenv import load_dotenv
from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Query,
    Request
)
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse, FileResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from database.connection import get_db
from database.health import check_database_health
from models.transaction import Transaction
from app.schemas import (
    TransactionCreate,
    TransactionResponse,
    TransactionPaginatedResponse,
    APIErrorResponse
)
from services.transaction_service import create_transaction
from core.logging_config import configure_logging
from core.request_middleware import RequestTracingMiddleware
from auth.routes import router as auth_router
from auth.google_routes import router as google_auth_router
from auth.dependencies import get_current_user, get_optional_user


load_dotenv()
configure_logging()

logger = logging.getLogger("nioryx")

RiskLevel = Literal["LOW", "MEDIUM", "HIGH", "CRITICAL"]

app = FastAPI(
    title=os.getenv("PROJECT_NAME", "NIORYX"),
    description=(
        "NIORYX by Vinay Konda Reddy Goluguri | "
        "Financial Fraud Intelligence Platform"
    ),
    version=os.getenv("PROJECT_VERSION", "1.0.0")
)

# --------------------------------------------------
# MIDDLEWARE
# --------------------------------------------------

app.add_middleware(RequestTracingMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(google_auth_router)


@app.on_event("startup")
def initialize_nioryx_database():
    initialize_feature_tables()


# --------------------------------------------------
# REQUEST ID HELPER
# --------------------------------------------------

def get_request_id(request: Request) -> str:
    return getattr(request.state, "request_id", "unknown")


def get_error_headers(request: Request, existing_headers=None):
    headers = dict(existing_headers or {})
    headers["X-Request-ID"] = get_request_id(request)
    return headers


# --------------------------------------------------
# CENTRALIZED ERROR HANDLING
# --------------------------------------------------

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    if exc.status_code == 409:
        error_code = "DUPLICATE_TRANSACTION"
    elif exc.status_code == 404:
        error_code = "NOT_FOUND"
    else:
        error_code = "HTTP_ERROR"

    message = (
        exc.detail
        if isinstance(exc.detail, str)
        else "The request could not be completed."
    )

    logger.warning(
        "HTTP error | request_id=%s | method=%s | path=%s | "
        "status=%s | code=%s",
        get_request_id(request),
        request.method,
        request.url.path,
        exc.status_code,
        error_code
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": message,
                "details": None
            }
        },
        headers=get_error_headers(request, exc.headers)
    )


@app.exception_handler(StarletteHTTPException)
async def starlette_http_exception_handler(
    request: Request,
    exc: StarletteHTTPException
):
    if exc.status_code == 404:
        error_code = "NOT_FOUND"
        message = "The requested resource was not found."
    else:
        error_code = "HTTP_ERROR"
        message = (
            exc.detail
            if isinstance(exc.detail, str)
            else "The request could not be completed."
        )

    logger.warning(
        "HTTP error | request_id=%s | method=%s | path=%s | "
        "status=%s | code=%s",
        get_request_id(request),
        request.method,
        request.url.path,
        exc.status_code,
        error_code
    )

    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": {
                "code": error_code,
                "message": message,
                "details": None
            }
        },
        headers=get_error_headers(request, exc.headers)
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError
):
    validation_details = [
        {
            "location": list(error["loc"]),
            "message": error["msg"],
            "type": error["type"]
        }
        for error in exc.errors()
    ]

    logger.warning(
        "Request validation failed | request_id=%s | "
        "method=%s | path=%s | error_count=%s",
        get_request_id(request),
        request.method,
        request.url.path,
        len(validation_details)
    )

    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": {
                "code": "VALIDATION_ERROR",
                "message": "The request contains invalid data.",
                "details": validation_details
            }
        },
        headers=get_error_headers(request)
    )


@app.exception_handler(Exception)
async def unexpected_exception_handler(
    request: Request,
    exc: Exception
):
    logger.exception(
        "Unexpected server exception | request_id=%s | "
        "method=%s | path=%s",
        get_request_id(request),
        request.method,
        request.url.path
    )

    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": {
                "code": "INTERNAL_SERVER_ERROR",
                "message": "An unexpected server error occurred.",
                "details": None
            }
        },
        headers=get_error_headers(request)
    )


# --------------------------------------------------
# API CONFIGURATION
# --------------------------------------------------

api_v1_router = APIRouter(
    prefix="/api/v1",
    tags=["API v1"]
)


@app.get("/")
def home():
    return FileResponse("frontend/dist/index.html")


@app.get("/about")
def about():
    return {
        "project": os.getenv("PROJECT_NAME"),
        "owner": os.getenv("PROJECT_OWNER"),
        "version": os.getenv("PROJECT_VERSION"),
        "purpose": "Real-Time Financial Fraud Detection"
    }


# --------------------------------------------------
# DATABASE HEALTH ENDPOINT
# --------------------------------------------------

@api_v1_router.get(
    "/health/database",
    summary="Check NIORYX database health",
    description="Checks whether the configured database is reachable."
)
def database_health():
    result = check_database_health()

    if result["status"] == "unhealthy":
        logger.error("NIORYX database health check reported unhealthy")
        raise HTTPException(
            status_code=503,
            detail="Database is currently unavailable."
        )

    return {
        "success": True,
        "service": "NIORYX Database",
        "health": result
    }


# --------------------------------------------------
# TRANSACTION ACCESS CONTROL
# --------------------------------------------------

def resolve_transaction_user_filter(
    current_user,
    requested_user_id: str | None
) -> str | None:
    """
    Anonymous visitors see the public live feed (all transactions, read-only).
    Analysts are restricted to their own transactions.
    Administrators may view all transactions or filter by user.
    """

    if current_user is None or current_user.role == "admin":
        return requested_user_id

    if (
        requested_user_id is not None
        and requested_user_id != current_user.user_id
    ):
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to access another user's transactions."
        )

    return current_user.user_id


# --------------------------------------------------
# SHARED TRANSACTION LOGIC
# --------------------------------------------------

def get_transactions_logic(
    page: int,
    page_size: int,
    user_id: str | None,
    risk_level: RiskLevel | None,
    db: Session
):
    query = db.query(Transaction)

    if user_id is not None:
        query = query.filter(Transaction.user_id == user_id)

    if risk_level is not None:
        query = query.filter(Transaction.risk_level == risk_level)

    total_transactions = query.count()
    total_pages = math.ceil(total_transactions / page_size)
    offset = (page - 1) * page_size

    transactions = (
        query
        .order_by(
            Transaction.timestamp.desc(),
            Transaction.transaction_id.desc()
        )
        .offset(offset)
        .limit(page_size)
        .all()
    )

    return {
        "page": page,
        "page_size": page_size,
        "total_transactions": total_transactions,
        "total_pages": total_pages,
        "transactions": transactions
    }


def create_transaction_logic(
    transaction_data: TransactionCreate,
    authenticated_user_id: str,
    db: Session
):
    try:
        return create_transaction(
            db,
            transaction_data,
            authenticated_user_id
        )

    except ValueError as error:
        raise HTTPException(
            status_code=409,
            detail=str(error)
        ) from error


# --------------------------------------------------
# LEGACY TRANSACTION ENDPOINTS
# --------------------------------------------------

@app.get(
    "/transactions",
    response_model=TransactionPaginatedResponse,
    summary="Get transactions (legacy route)"
)
def get_transactions(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str | None = Query(default=None, min_length=1),
    risk_level: RiskLevel | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_optional_user)
):
    authorized_user_filter = resolve_transaction_user_filter(
        current_user,
        user_id
    )

    return get_transactions_logic(
        page,
        page_size,
        authorized_user_filter,
        risk_level,
        db
    )


@app.post(
    "/transactions",
    response_model=TransactionResponse,
    status_code=201,
    summary="Create transaction (legacy route)"
)
def add_transaction(
    transaction_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return create_transaction_logic(
        transaction_data,
        current_user.user_id,
        db
    )


# --------------------------------------------------
# VERSION 1 TRANSACTION ENDPOINTS
# --------------------------------------------------

@api_v1_router.get(
    "/transactions",
    response_model=TransactionPaginatedResponse,
    summary="Get transactions"
)
def get_transactions_v1(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    user_id: str | None = Query(default=None, min_length=1),
    risk_level: RiskLevel | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(get_optional_user)
):
    authorized_user_filter = resolve_transaction_user_filter(
        current_user,
        user_id
    )

    return get_transactions_logic(
        page,
        page_size,
        authorized_user_filter,
        risk_level,
        db
    )


@api_v1_router.post(
    "/transactions",
    response_model=TransactionResponse,
    status_code=201,
    summary="Create transaction"
)
def add_transaction_v1(
    transaction_data: TransactionCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    return create_transaction_logic(
        transaction_data,
        current_user.user_id,
        db
    )


app.include_router(api_v1_router)

# Register all NIORYX feature APIs.
app.include_router(application_router)

# Serve the built NIORYX frontend after all API routes.
app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="frontend")