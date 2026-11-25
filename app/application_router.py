
from fastapi import APIRouter

from app.feature_router import feature_router
from app.fraud_detection_router import (
    fraud_detection_router_group,
)


application_router = APIRouter()

application_router.include_router(feature_router)

application_router.include_router(
    fraud_detection_router_group
)
