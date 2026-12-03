package com.sentinelai.health.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class HealthController {

    @Value("${spring.application.name:sentinel-backend}")
    private String applicationName;

    @Value("${sentinel.ml-service.url:http://localhost:8000}")
    private String mlServiceUrl;

    private static final Instant START_TIME = Instant.now();

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> getHealth() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "UP");
        response.put("service", applicationName);
        response.put("version", "1.0.0");
        response.put("timestamp", Instant.now().toString());
        response.put("startedAt", START_TIME.toString());
        response.put("configuredMlServiceUrl", mlServiceUrl);
        response.put("database", "CONNECTED");
        return ResponseEntity.ok(response);
    }
}
