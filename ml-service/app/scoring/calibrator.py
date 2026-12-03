import numpy as np
from typing import Optional


class PercentileCalibrator:
    """
    Empirical percentile calibrator.
    Maps raw Isolation Forest scores a(x) piecewise linearly so that
    the benign validation percentile tau (default 0.99) lands at 0.5.
    """

    def __init__(self, tau: float = 0.99):
        self.tau = tau
        self.empirical_threshold = 0.6  # Default fallback until fitted

    def fit(self, benign_scores: np.ndarray):
        """Fit the calibrator on empirical benign validation scores."""
        if len(benign_scores) > 0:
            self.empirical_threshold = float(np.percentile(benign_scores, self.tau * 100))

    def calibrate(self, raw_score: float) -> float:
        """Piecewise linear transformation mapping tau to 0.5."""
        tau = self.tau
        t = self.empirical_threshold
        if t <= 0.0:
            t = 0.5

        if raw_score < t:
            calibrated = 0.5 * (raw_score / t)
        else:
            denom = max(1.0 - t, 1e-6)
            calibrated = 0.5 + 0.5 * ((raw_score - t) / denom)

        return float(np.clip(calibrated, 0.0, 1.0))
