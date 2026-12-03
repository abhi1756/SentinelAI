import time
import numpy as np
from fastapi import APIRouter
from app.schemas.telemetry import BehavioralWindowRequest
from app.schemas.detection import DetectionResult
from app.detection.rules import rule_engine
from app.detection.isolation_forest import isolation_detector
from app.detection.random_forest import random_detector
from app.scoring.calibrator import PercentileCalibrator
from app.scoring.risk_engine import risk_engine

router = APIRouter(prefix="/api/v1/ml", tags=["Detection & Inference"])
calibrator = PercentileCalibrator()

FEATURE_NAMES = [
    "request_count",
    "endpoint_diversity",
    "error_ratio",
    "auth_failure_count",
    "distinct_resource_ids",
    "inter_arrival_jitter",
    "method_entropy",
]


@router.post("/predict-window", response_model=DetectionResult)
def predict_behavioral_window(window: BehavioralWindowRequest):
    start_t = time.perf_counter()

    # 1. Rule Engine evaluation
    rule_score, violations = rule_engine.evaluate(window)

    # 2. Extract feature vector
    feat_vec = np.array([
        window.request_count,
        window.endpoint_diversity,
        window.error_ratio,
        window.auth_failure_count,
        window.distinct_resource_ids,
        window.inter_arrival_jitter,
        window.method_entropy,
    ])

    # 3. Model B: Isolation Forest + Percentile Calibration
    raw_if_score = isolation_detector.score(feat_vec)
    calibrated_if = calibrator.calibrate(raw_if_score)

    # 4. Model C: Random Forest
    rf_prob = random_detector.predict_probability(feat_vec)

    # 5. Composite Risk Calculation
    composite_risk, severity, action = risk_engine.calculate_risk(
        rule_score=rule_score,
        if_calibrated=calibrated_if,
        rf_prob=rf_prob,
    )

    # 6. Feature Explanations
    explanations = random_detector.explain(feat_vec, FEATURE_NAMES)
    primary_factors = violations if violations else explanations

    elapsed_ms = round((time.perf_counter() - start_t) * 1000.0, 2)

    return DetectionResult(
        client_hash=window.client_hash,
        rule_score=round(rule_score, 4),
        isolation_forest_score=round(calibrated_if, 4),
        random_forest_prob=round(rf_prob, 4),
        composite_risk_score=composite_risk,
        severity_tier=severity,
        recommended_action=action,
        primary_factors=primary_factors,
        rule_violations=violations,
        latency_ms=elapsed_ms,
    )
