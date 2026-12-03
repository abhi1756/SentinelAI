from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class DetectionResult(BaseModel):
    client_hash: str
    rule_score: float = Field(..., ge=0.0, le=1.0)
    isolation_forest_score: float = Field(..., ge=0.0, le=1.0)
    random_forest_prob: float = Field(..., ge=0.0, le=1.0)
    composite_risk_score: float = Field(..., ge=0.0, le=100.0)
    severity_tier: str = Field(..., description="LOW, MEDIUM, HIGH, or CRITICAL")
    recommended_action: str = Field(..., description="ALLOW, REVIEW, RATE_LIMIT, or TEMPORARY_BLOCK")
    primary_factors: List[str] = Field(default_factory=list)
    rule_violations: List[str] = Field(default_factory=list)
    latency_ms: float


class ModelEvaluationSummary(BaseModel):
    model_name: str
    dataset_name: str
    samples_evaluated: int
    precision: float
    recall: float
    f1_score: float
    false_positive_rate: float
    pr_auc: Optional[float] = None
    mean_latency_ms: float
