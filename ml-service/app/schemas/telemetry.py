from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


class BehavioralWindowRequest(BaseModel):
    client_hash: str = Field(..., description="Salted SHA-256 hash of client identity")
    window_seconds: int = Field(default=60, ge=10, le=300)
    request_count: int = Field(..., ge=0, description="Total requests observed in sliding window")
    endpoint_diversity: int = Field(..., ge=0, description="Count of distinct URI templates visited")
    error_ratio: float = Field(..., ge=0.0, le=1.0, description="Ratio of 4xx and 5xx errors")
    auth_failure_count: int = Field(..., ge=0, description="Count of 401/403 status codes")
    distinct_resource_ids: int = Field(..., ge=0, description="Count of unique integer/UUID path arguments (BOLA)")
    inter_arrival_jitter: float = Field(..., ge=0.0, description="Standard deviation of inter-request intervals")
    method_entropy: float = Field(default=0.0, ge=0.0, description="Shannon entropy of HTTP verbs")


class PayloadFeatureRequest(BaseModel):
    client_hash: str
    endpoint: str
    method: str
    query_string: Optional[str] = ""
    body: Optional[str] = ""
    header_count: int = 0


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    uptime_seconds: float
    models_loaded: Dict[str, bool]
