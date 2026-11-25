
from fastapi import APIRouter

from app.fraud_detection_routes import router as fraud_detection_router
from app.fraud_detection_audit_routes import router as fraud_audit_router
from app.fraud_detection_workflow_routes import (
    router as fraud_workflow_router,
)


fraud_detection_router_group = APIRouter()

fraud_detection_router_group.include_router(
    fraud_detection_router
)

fraud_detection_router_group.include_router(
    fraud_audit_router
)

fraud_detection_router_group.include_router(
    fraud_workflow_router
)
