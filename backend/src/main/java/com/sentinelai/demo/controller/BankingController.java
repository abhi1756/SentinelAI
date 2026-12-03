package com.sentinelai.demo.controller;

import com.sentinelai.telemetry.model.ApiEvent;
import com.sentinelai.telemetry.service.TelemetryAggregator;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.*;

@RestController
@RequestMapping("/api/v1/demo")
public class BankingController {

    private final TelemetryAggregator telemetryAggregator;

    public BankingController(TelemetryAggregator telemetryAggregator) {
        this.telemetryAggregator = telemetryAggregator;
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> demoLogin(@RequestBody Map<String, String> creds) {
        String username = creds.get("username");
        String password = creds.get("password");

        if ("user@bank.com".equals(username) && "securePass123!".equals(password)) {
            return ResponseEntity.ok(Map.of("status", "SUCCESS", "token", "demo_jwt_session_token_xyz987"));
        }
        return ResponseEntity.status(401).body(Map.of("error", "Invalid banking credentials"));
    }

    @GetMapping("/accounts/me")
    public ResponseEntity<?> getMyAccount() {
        return ResponseEntity.ok(Map.of(
                "accountId", "ACC-7829-001",
                "holderName", "Ankur Budhauliya",
                "balance", 14500.50,
                "currency", "INR",
                "status", "ACTIVE"
        ));
    }

    @GetMapping("/accounts/{id}")
    public ResponseEntity<?> getAccountById(@PathVariable("id") String id) {
        // Simulates an endpoint vulnerable to BOLA / IDOR if accessed across multiple IDs
        return ResponseEntity.ok(Map.of(
                "accountId", id,
                "holderName", "Customer #" + Math.abs(id.hashCode() % 1000),
                "balance", 8250.00,
                "currency", "INR"
        ));
    }

    @PostMapping("/transfers")
    public ResponseEntity<?> executeTransfer(@RequestBody Map<String, Object> transfer) {
        return ResponseEntity.ok(Map.of(
                "transactionId", "TXN-" + UUID.randomUUID().toString().substring(0, 8),
                "status", "COMPLETED",
                "amount", transfer.getOrDefault("amount", 100),
                "timestamp", Instant.now().toString()
        ));
    }

    /**
     * Research & Viva Demonstration Tool:
     * Generates realistic traffic scenarios on demand to demonstrate detection
     * and trigger explainable alerts live on the dashboard.
     */
    @PostMapping("/simulate-traffic")
    public ResponseEntity<?> simulateTraffic(@RequestParam(defaultValue = "NORMAL") String scenario) {
        String clientHash = "sim_" + scenario.toLowerCase() + "_" + UUID.randomUUID().toString().substring(0, 6);
        int generatedCount = 0;

        switch (scenario.toUpperCase()) {
            case "BRUTE_FORCE" -> {
                // Generates 8 failed login attempts in 10 seconds
                for (int i = 0; i < 8; i++) {
                    ApiEvent ev = new ApiEvent(clientHash, "POST", "/api/v1/demo/auth/login", 401, 45, Instant.now().minusSeconds(8 - i));
                    telemetryAggregator.recordEvent(ev);
                    generatedCount++;
                }
            }
            case "BOLA" -> {
                // Generates 22 sequential account queries across distinct IDs in 15 seconds
                for (int i = 100; i < 122; i++) {
                    ApiEvent ev = new ApiEvent(clientHash, "GET", "/api/v1/demo/accounts/" + i, 200, 30, Instant.now().minusSeconds(122 - i));
                    telemetryAggregator.recordEvent(ev);
                    generatedCount++;
                }
            }
            case "SCAN" -> {
                // Probes administrative and hidden endpoints with high 404 error rate
                String[] scanPaths = {"/admin", "/actuator/env", "/internal/keys", "/api/v2/config", "/backup.sql", "/phpmyadmin", "/api/v1/users", "/server-status"};
                for (String path : scanPaths) {
                    ApiEvent ev = new ApiEvent(clientHash, "GET", path, 404, 25, Instant.now());
                    telemetryAggregator.recordEvent(ev);
                    generatedCount++;
                }
            }
            case "BURST" -> {
                // Generates 115 rapid requests (rate limit abuse)
                for (int i = 0; i < 115; i++) {
                    ApiEvent ev = new ApiEvent(clientHash, "POST", "/api/v1/demo/transfers", 200, 15, Instant.now().minusSeconds(i % 30));
                    telemetryAggregator.recordEvent(ev);
                    generatedCount++;
                }
            }
            default -> {
                // Normal legitimate browsing
                String[] normalPaths = {"/api/v1/demo/accounts/me", "/api/v1/demo/transfers", "/api/v1/demo/accounts/ACC-7829-001"};
                for (int i = 0; i < 6; i++) {
                    ApiEvent ev = new ApiEvent(clientHash, "GET", normalPaths[i % normalPaths.length], 200, 35, Instant.now().minusSeconds(30 - i * 5));
                    telemetryAggregator.recordEvent(ev);
                    generatedCount++;
                }
            }
        }

        return ResponseEntity.ok(Map.of(
                "scenario", scenario,
                "clientHash", clientHash,
                "eventsGenerated", generatedCount,
                "status", "DISPATCHED_TO_PIPELINE"
        ));
    }
}
