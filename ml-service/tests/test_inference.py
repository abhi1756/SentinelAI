from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "UP"
    assert "isolation_forest" in data["models_loaded"]


def test_predict_window_normal():
    payload = {
        "client_hash": "test_normal_client",
        "window_seconds": 60,
        "request_count": 12,
        "endpoint_diversity": 2,
        "error_ratio": 0.0,
        "auth_failure_count": 0,
        "distinct_resource_ids": 1,
        "inter_arrival_jitter": 1.2,
        "method_entropy": 0.2
    }
    response = client.post("/api/v1/ml/predict-window", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["client_hash"] == "test_normal_client"
    assert data["composite_risk_score"] < 40.0
    assert data["severity_tier"] == "LOW"
    assert data["recommended_action"] == "ALLOW"


def test_predict_window_brute_force():
    payload = {
        "client_hash": "test_attacker_bruteforce",
        "window_seconds": 60,
        "request_count": 120,
        "endpoint_diversity": 12,
        "error_ratio": 0.75,
        "auth_failure_count": 10,
        "distinct_resource_ids": 35,
        "inter_arrival_jitter": 0.02,
        "method_entropy": 0.8
    }
    response = client.post("/api/v1/ml/predict-window", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["composite_risk_score"] >= 70.0
    assert data["severity_tier"] in ["HIGH", "CRITICAL"]
    assert len(data["primary_factors"]) > 0
