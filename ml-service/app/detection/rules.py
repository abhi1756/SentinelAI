from typing import Tuple, List
from app.schemas.telemetry import BehavioralWindowRequest


class BaselineRuleEngine:
    """
    Deterministic rule-based baseline evaluator.
    Evaluates explicit security heuristics for rate limits, brute force,
    endpoint scanning, and BOLA/IDOR enumeration.
    """

    def evaluate(self, window: BehavioralWindowRequest) -> Tuple[float, List[str]]:
        violations = []
        score = 0.0

        # RULE 01: Excessive Request Burst / Flooding
        if window.request_count > 100:
            violations.append(f"Request burst detected: {window.request_count} reqs in {window.window_seconds}s")
            score += 0.35

        # RULE 02: Credential Stuffing / Brute Force
        if window.auth_failure_count >= 5:
            violations.append(f"Credential attack suspected: {window.auth_failure_count} auth failures")
            score += 0.40

        # RULE 03: Endpoint Scanning / Reconnaissance
        if window.endpoint_diversity >= 8 and window.error_ratio > 0.4:
            violations.append(f"Reconnaissance scan detected: {window.endpoint_diversity} endpoints with {window.error_ratio*100:.1f}% errors")
            score += 0.30

        # RULE 04: BOLA / IDOR Sequential Resource Enumeration
        if window.distinct_resource_ids >= 15:
            violations.append(f"Resource enumeration detected: {window.distinct_resource_ids} distinct object IDs accessed")
            score += 0.35

        normalized_score = min(score, 1.0)
        return normalized_score, violations


rule_engine = BaselineRuleEngine()
