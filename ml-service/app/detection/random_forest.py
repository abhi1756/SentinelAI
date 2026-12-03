import os
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from typing import Optional, List


class RandomForestDetector:
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path
        self.model = None
        self._initialize_or_load()

    def _initialize_or_load(self):
        if self.model_path and os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
        else:
            self.model = RandomForestClassifier(
                n_estimators=100,
                min_samples_leaf=2,
                class_weight="balanced",
                random_state=42,
            )
            # Train on initial synthetic baseline (benign + attack families)
            rng = np.random.RandomState(42)
            # Benign samples (label 0)
            benign = np.column_stack([
                rng.poisson(lam=12, size=150),
                rng.randint(1, 4, size=150),
                rng.uniform(0.0, 0.05, size=150),
                rng.poisson(lam=0.1, size=150),
                rng.randint(1, 3, size=150),
                rng.uniform(0.5, 2.0, size=150),
                rng.uniform(0.1, 0.4, size=150),
            ])
            # Attack samples (label 1: bursts, brute-force, scans, BOLA)
            attacks = np.column_stack([
                rng.poisson(lam=120, size=150),
                rng.randint(8, 25, size=150),
                rng.uniform(0.4, 0.9, size=150),
                rng.poisson(lam=8, size=150),
                rng.randint(15, 60, size=150),
                rng.uniform(0.01, 0.1, size=150),
                rng.uniform(0.7, 1.2, size=150),
            ])
            X = np.vstack([benign, attacks])
            y = np.array([0] * 150 + [1] * 150)
            self.model.fit(X, y)

    def predict_probability(self, feature_vector: np.ndarray) -> float:
        """Returns the probability p(attack) in [0, 1]."""
        if feature_vector.ndim == 1:
            feature_vector = feature_vector.reshape(1, -1)
        probs = self.model.predict_proba(feature_vector)[0]
        # index 1 represents attack class
        return float(probs[1]) if len(probs) > 1 else 0.0

    def explain(self, feature_vector: np.ndarray, feature_names: List[str]) -> List[str]:
        """Returns top feature contributions for explainable alert reporting."""
        importances = self.model.feature_importances_
        sorted_indices = np.argsort(importances)[::-1]
        top_reasons = []
        for idx in sorted_indices[:3]:
            top_reasons.append(f"{feature_names[idx]} (importance: {importances[idx]:.2f})")
        return top_reasons


random_detector = RandomForestDetector()
