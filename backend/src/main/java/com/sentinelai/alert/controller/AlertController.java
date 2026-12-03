package com.sentinelai.alert.controller;

import com.sentinelai.alert.model.AlertStatus;
import com.sentinelai.alert.model.SecurityAlert;
import com.sentinelai.alert.model.Severity;
import com.sentinelai.alert.repository.AlertRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/alerts")
public class AlertController {

    private final AlertRepository alertRepository;

    public AlertController(AlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    @GetMapping
    public ResponseEntity<List<SecurityAlert>> getAlerts(
            @RequestParam(required = false) Severity severity,
            @RequestParam(required = false) AlertStatus status) {

        if (severity != null) {
            return ResponseEntity.ok(alertRepository.findBySeverityOrderByTriggeredAtDesc(severity));
        }
        if (status != null) {
            return ResponseEntity.ok(alertRepository.findByStatusOrderByTriggeredAtDesc(status));
        }
        return ResponseEntity.ok(alertRepository.findTop50ByOrderByTriggeredAtDesc());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getAlertById(@PathVariable("id") UUID id) {
        return alertRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateAlertStatus(
            @PathVariable("id") UUID id,
            @RequestBody Map<String, String> body) {

        String statusStr = body.get("status");
        if (statusStr == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "status is required"));
        }

        return alertRepository.findById(id)
                .map(alert -> {
                    alert.setStatus(AlertStatus.valueOf(statusStr));
                    alertRepository.save(alert);
                    return ResponseEntity.ok(alert);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
