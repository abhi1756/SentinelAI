from typing import Tuple, List
from app.config import settings


class CompositeRiskEngine:
    """
    Computes explainable composite risk scores R in [0, 100]
    and maps them to actionable operational severity tiers.
    """

    def __init__(
        self,
        w_rule: float = settings.WEIGHT_RULE,
        w_if: float = settings.WEIGHT_IF,
        w_rf: float = settings.WEIGHT_RF,
    ):
        self.w_rule = w_rule
        self.w_if = w_if
        self.w_rf = w_rf

    def calculate_risk(
        self, rule_score: float, if_calibrated: float, rf_prob: float
    ) -> Tuple[float, str, str]:
        """
        Computes composite risk score and operational tier.
        Returns: (composite_score, severity_tier, recommended_action)
        """
        # Weighted combination scaled to [0, 100]
        score = 100.0 * (
            self.w_rule * rule_score
            + self.w_if * if_calibrated
            + self.w_rf * rf_prob
        )
        score = round(float(min(max(score, 0.0), 100.0)), 2)

        # Operational Tier Mapping
        if score < settings.THRESH_LOW:
            severity = "LOW"
            action = "ALLOW"
        elif score < settings.THRESH_MEDIUM:
            severity = "MEDIUM"
            action = "REVIEW"
        elif score < settings.THRESH_CRITICAL:
            severity = "HIGH"
            action = "RATE_LIMIT"
        else:
            severity = "CRITICAL"
            action = "TEMPORARY_BLOCK"

        return score, severity, action


risk_engine = CompositeRiskEngine()
