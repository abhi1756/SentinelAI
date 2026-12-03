import time
from fastapi import APIRouter
from app.config import settings
from app.schemas.telemetry import HealthResponse
from app.detection.isolation_forest import isolation_detector
from app.detection.random_forest import random_detector

router = APIRouter(tags=["Health"])
_START_TIME = time.time()


@router.get("/health", response_model=HealthResponse)
def get_health():
    return HealthResponse(
        status="UP",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        uptime_seconds=round(time.time() - _START_TIME, 2),
        models_loaded={
            "isolation_forest": isolation_detector.model is not None,
            "random_forest": random_detector.model is not None,
            "rule_engine": True,
        },
    )
