package com.sentinelai.telemetry.service;

import com.sentinelai.alert.model.AlertStatus;
import com.sentinelai.alert.model.SecurityAlert;
import com.sentinelai.alert.model.Severity;
import com.sentinelai.alert.repository.AlertRepository;
import com.sentinelai.policy.model.SecurityPolicy;
import com.sentinelai.policy.repository.PolicyRepository;
import com.sentinelai.telemetry.model.ApiEvent;
import com.sentinelai.telemetry.repository.ApiEventRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class TelemetryAggregator {

    private final ApiEventRepository apiEventRepository;
    private final AlertRepository alertRepository;
    private final PolicyRepository policyRepository;
    private final RestClient restClient;

    // Per-client sliding window buffer (default 60s)
    private final Map<String, Deque<ApiEvent>> windowBuffer = new ConcurrentHashMap<>();
    private static final long WINDOW_SECONDS = 60L;
    private static final Pattern NUMERIC_ID_PATTERN = Pattern.compile("/(\\d+|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})");

    public TelemetryAggregator(
            ApiEventRepository apiEventRepository,
            AlertRepository alertRepository,
            PolicyRepository policyRepository,
            @Value("${sentinel.ml-service.url:http://localhost:8000}") String mlServiceUrl) {
        this.apiEventRepository = apiEventRepository;
        this.alertRepository = alertRepository;
        this.policyRepository = policyRepository;
        this.restClient = RestClient.builder()
                .baseUrl(mlServiceUrl)
                .build();
    }

    public void recordEvent(ApiEvent event) {
        // 1. Save event to database
        apiEventRepository.save(event);

        // 2. Buffer in sliding window
        Deque<ApiEvent> clientQueue = windowBuffer.computeIfAbsent(event.getClientHash(), k -> new ArrayDeque<>());
        synchronized (clientQueue) {
            clientQueue.addLast(event);
            Instant cutoff = event.getTimestamp().minus(Duration.ofSeconds(WINDOW_SECONDS));
            while (!clientQueue.isEmpty() && clientQueue.peekFirst().getTimestamp().isBefore(cutoff)) {
                clientQueue.removeFirst();
            }

            // Only evaluate once sufficient telemetry exists (or immediately on errors)
            if (clientQueue.size() >= 3 || event.getResponseStatus() >= 400) {
                evaluateWindow(event.getClientHash(), new ArrayList<>(clientQueue));
            }
        }
    }

    private void evaluateWindow(String clientHash, List<ApiEvent> events) {
        int requestCount = events.size();
        Set<String> distinctEndpoints = new HashSet<>();
        Set<String> distinctResourceIds = new HashSet<>();
        Map<String, Integer> methodCounts = new HashMap<>();
        int errorCount = 0;
        int authFailures = 0;

        List<Long> timestamps = new ArrayList<>();
        for (ApiEvent ev : events) {
            distinctEndpoints.add(ev.getUriTemplate());
            methodCounts.put(ev.getMethod(), methodCounts.getOrDefault(ev.getMethod(), 0) + 1);
            timestamps.add(ev.getTimestamp().toEpochMilli());

            if (ev.getResponseStatus() >= 400) {
                errorCount++;
            }
            if (ev.getResponseStatus() == 401 || ev.getResponseStatus() == 403) {
                authFailures++;
            }

            Matcher matcher = NUMERIC_ID_PATTERN.matcher(ev.getUriTemplate());
            while (matcher.find()) {
                distinctResourceIds.add(matcher.group(1));
            }
        }

        double errorRatio = (double) errorCount / Math.max(requestCount, 1);

        // Calculate inter-arrival jitter (std dev of delta ms)
        double jitter = 0.5;
        if (timestamps.size() > 1) {
            List<Double> deltas = new ArrayList<>();
            for (int i = 1; i < timestamps.size(); i++) {
                deltas.add((double) (timestamps.get(i) - timestamps.get(i - 1)));
            }
            double mean = deltas.stream().mapToDouble(d -> d).average().orElse(0.0);
            double variance = deltas.stream().mapToDouble(d -> Math.pow(d - mean, 2)).average().orElse(0.0);
            jitter = Math.sqrt(variance) / 1000.0;
        }

        // Method entropy
        double entropy = 0.0;
        for (int count : methodCounts.values()) {
            double p = (double) count / requestCount;
            if (p > 0.0) {
                entropy -= p * (Math.log(p) / Math.log(2));
            }
        }

        // ML Service Payload
        Map<String, Object> mlRequest = new HashMap<>();
        mlRequest.put("client_hash", clientHash);
        mlRequest.put("window_seconds", WINDOW_SECONDS);
        mlRequest.put("request_count", requestCount);
        mlRequest.put("endpoint_diversity", distinctEndpoints.size());
        mlRequest.put("error_ratio", Math.round(errorRatio * 1000.0) / 1000.0);
        mlRequest.put("auth_failure_count", authFailures);
        mlRequest.put("distinct_resource_ids", distinctResourceIds.size());
        mlRequest.put("inter_arrival_jitter", Math.round(jitter * 1000.0) / 1000.0);
        mlRequest.put("method_entropy", Math.round(entropy * 1000.0) / 1000.0);

        // Invoke ML or Fallback
        try {
            Map<?, ?> mlResp = restClient.post()
                    .uri("/api/v1/ml/predict-window")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(mlRequest)
                    .retrieve()
                    .body(Map.class);

            if (mlResp != null) {
                processMlResult(clientHash, mlResp);
                return;
            }
        } catch (Exception e) {
            // ML Service unreachable fallback: rule-based local evaluation
            processFallbackRule(clientHash, requestCount, distinctEndpoints.size(), errorRatio, authFailures, distinctResourceIds.size());
        }
    }

    private void processMlResult(String clientHash, Map<?, ?> resp) {
        double riskScore = ((Number) resp.get("composite_risk_score")).doubleValue();
        if (riskScore < 40.0) {
            return; // Normal traffic, no alert
        }

        String severityStr = (String) resp.get("severity_tier");
        Severity severity = Severity.valueOf(severityStr != null ? severityStr : "MEDIUM");
        String action = (String) resp.get("recommended_action");
        double ruleScore = ((Number) resp.get("rule_score")).doubleValue();
        double ifScore = ((Number) resp.get("isolation_forest_score")).doubleValue();
        double rfProb = ((Number) resp.get("random_forest_prob")).doubleValue();

        @SuppressWarnings("unchecked")
        List<String> factors = (List<String>) resp.get("primary_factors");
        String explanation = factors != null ? String.join("; ", factors) : "Elevated risk score detected";

        String alertType = "Behavioral Anomaly";
        if (explanation.contains("Credential") || explanation.contains("auth")) alertType = "Credential Abuse";
        else if (explanation.contains("enumeration") || explanation.contains("resource")) alertType = "BOLA / Resource Enumeration";
        else if (explanation.contains("Reconnaissance") || explanation.contains("scan")) alertType = "Endpoint Reconnaissance";
        else if (explanation.contains("burst") || explanation.contains("burst")) alertType = "Rate Abuse / Flooding";

        SecurityAlert alert = new SecurityAlert(
                clientHash, alertType, ruleScore, ifScore, rfProb, riskScore, severity, action, explanation
        );
        alertRepository.save(alert);
    }

    private void processFallbackRule(String clientHash, int reqCount, int endpoints, double errorRatio, int authFails, int resources) {
        double score = 0.0;
        List<String> reasons = new ArrayList<>();

        if (reqCount > 100) { score += 40.0; reasons.add("Request burst: " + reqCount + " reqs/min"); }
        if (authFails >= 5) { score += 50.0; reasons.add("Credential brute force: " + authFails + " failed logins"); }
        if (endpoints >= 8 && errorRatio > 0.4) { score += 35.0; reasons.add("Endpoint scanning: " + endpoints + " endpoints visited"); }
        if (resources >= 15) { score += 45.0; reasons.add("Resource enumeration (BOLA): " + resources + " distinct IDs"); }

        if (score >= 40.0) {
            Severity severity = score >= 90.0 ? Severity.CRITICAL : (score >= 70.0 ? Severity.HIGH : Severity.MEDIUM);
            SecurityAlert alert = new SecurityAlert(
                    clientHash, "Local Fallback Anomaly", score / 100.0, 0.5, 0.5, Math.min(score, 100.0),
                    severity, severity == Severity.CRITICAL ? "TEMPORARY_BLOCK" : "REVIEW",
                    String.join("; ", reasons)
            );
            alertRepository.save(alert);
        }
    }
}
