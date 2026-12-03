package com.sentinelai.dashboard.controller;

import com.sentinelai.alert.model.Severity;
import com.sentinelai.alert.repository.AlertRepository;
import com.sentinelai.telemetry.model.ApiEvent;
import com.sentinelai.telemetry.repository.ApiEventRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final ApiEventRepository apiEventRepository;
    private final AlertRepository alertRepository;

    public DashboardController(ApiEventRepository apiEventRepository, AlertRepository alertRepository) {
        this.apiEventRepository = apiEventRepository;
        this.alertRepository = alertRepository;
    }

    @GetMapping("/metrics")
    public ResponseEntity<Map<String, Object>> getDashboardMetrics() {
        long totalRequests = apiEventRepository.count();
        long totalAlerts = alertRepository.count();
        long criticalAlerts = alertRepository.countBySeverity(Severity.CRITICAL);
        long highAlerts = alertRepository.countBySeverity(Severity.HIGH);
        long mediumAlerts = alertRepository.countBySeverity(Severity.MEDIUM);

        List<ApiEvent> recentEvents = apiEventRepository.findTop100ByOrderByTimestampDesc();
        double avgLatency = recentEvents.stream()
                .mapToLong(ApiEvent::getResponseTimeMs)
                .average()
                .orElse(12.5);

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalRequests", totalRequests);
        metrics.put("totalAlerts", totalAlerts);
        metrics.put("criticalAlerts", criticalAlerts);
        metrics.put("highAlerts", highAlerts);
        metrics.put("mediumAlerts", mediumAlerts);
        metrics.put("averageLatencyMs", Math.round(avgLatency * 10.0) / 10.0);
        metrics.put("recentEvents", recentEvents.stream().limit(15).toList());
        metrics.put("recentAlerts", alertRepository.findTop50ByOrderByTriggeredAtDesc().stream().limit(6).toList());

        // Severity Distribution Breakdown
        Map<String, Long> severityCounts = new HashMap<>();
        severityCounts.put("CRITICAL", criticalAlerts);
        severityCounts.put("HIGH", highAlerts);
        severityCounts.put("MEDIUM", mediumAlerts);
        severityCounts.put("LOW", alertRepository.countBySeverity(Severity.LOW));
        metrics.put("severityBreakdown", severityCounts);

        return ResponseEntity.ok(metrics);
    }
}
