
from fastapi import APIRouter

from app.investigation_routes import router as investigation_router
from app.evidence_routes import router as evidence_router
from app.notification_routes import router as notification_router
from app.report_routes import router as report_router
from app.dashboard_routes import router as dashboard_router
from app.fraud_routes import router as fraud_router
from app.fraud_signal_routes import router as fraud_signal_router

from dataset_intelligence.routes import router as dataset_router


feature_router = APIRouter()

feature_router.include_router(investigation_router)
feature_router.include_router(evidence_router)
feature_router.include_router(notification_router)
feature_router.include_router(report_router)
feature_router.include_router(dashboard_router)
feature_router.include_router(fraud_router)
feature_router.include_router(fraud_signal_router)
feature_router.include_router(dataset_router)
