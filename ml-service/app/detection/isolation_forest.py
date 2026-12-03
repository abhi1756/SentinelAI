import os
import joblib
import numpy as np
from sklearn.ensemble import IsolationForest
from typing import Optional


class IsolationForestDetector:
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path
        self.model = None
        self._initialize_or_load()

    def _initialize_or_load(self):
        if self.model_path and os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
        else:
            # Initialize default calibrated model fitted on simulated normal baseline
            self.model = IsolationForest(
                n_estimators=100,
                max_samples=128,
                contamination=0.01,
                random_state=42,
            )
            # Baseline normal training samples (7 features: req_cnt, endpoints, err_ratio, auth_fail, resource_ids, jitter, entropy)
            rng = np.random.RandomState(42)
            normal_synthetic = np.column_stack([
                rng.poisson(lam=15, size=200),        # request_count
                rng.randint(1, 4, size=200),          # endpoint_diversity
                rng.uniform(0.0, 0.05, size=200),     # error_ratio
                rng.poisson(lam=0.1, size=200),       # auth_failures
                rng.randint(1, 3, size=200),          # resource_ids
                rng.uniform(0.5, 2.0, size=200),      # jitter
                rng.uniform(0.1, 0.4, size=200),      # method_entropy
            ])
            self.model.fit(normal_synthetic)

    def score(self, feature_vector: np.ndarray) -> float:
        """
        Returns anomaly score mapped to [0, 1]. Higher indicates more anomalous.
        """
        if feature_vector.ndim == 1:
            feature_vector = feature_vector.reshape(1, -1)
        # raw decision function: negative for anomalies, positive for inliers
        raw_score = -self.model.decision_function(feature_vector)[0]
        # map to approximately [0, 1] using sigmoid
        normalized = 1.0 / (1.0 + np.exp(-raw_score * 5.0))
        return float(np.clip(normalized, 0.0, 1.0))


isolation_detector = IsolationForestDetector()
