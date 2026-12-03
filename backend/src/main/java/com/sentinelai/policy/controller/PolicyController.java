package com.sentinelai.policy.controller;

import com.sentinelai.policy.model.SecurityPolicy;
import com.sentinelai.policy.repository.PolicyRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/policies")
public class PolicyController {

    private final PolicyRepository policyRepository;

    public PolicyController(PolicyRepository policyRepository) {
        this.policyRepository = policyRepository;
    }

    @GetMapping
    public ResponseEntity<List<SecurityPolicy>> getPolicies() {
        return ResponseEntity.ok(policyRepository.findAll());
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updatePolicy(@PathVariable("id") UUID id, @RequestBody Map<String, Object> updates) {
        return policyRepository.findById(id)
                .map(policy -> {
                    if (updates.containsKey("mediumThreshold")) {
                        policy.setMediumThreshold(((Number) updates.get("mediumThreshold")).doubleValue());
                    }
                    if (updates.containsKey("highThreshold")) {
                        policy.setHighThreshold(((Number) updates.get("highThreshold")).doubleValue());
                    }
                    if (updates.containsKey("criticalThreshold")) {
                        policy.setCriticalThreshold(((Number) updates.get("criticalThreshold")).doubleValue());
                    }
                    if (updates.containsKey("enforceMode")) {
                        policy.setEnforceMode((Boolean) updates.get("enforceMode"));
                    }
                    policy.setUpdatedAt(Instant.now());
                    policyRepository.save(policy);
                    return ResponseEntity.ok(policy);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Bean
    public CommandLineRunner initDefaultPolicy() {
        return args -> {
            if (policyRepository.count() == 0) {
                SecurityPolicy defaultPolicy = new SecurityPolicy(
                        "Default Adaptive Detection Policy",
                        40.0,
                        70.0,
                        90.0,
                        false // Monitor-only by default for safety
                );
                policyRepository.save(defaultPolicy);
            }
        };
    }
}
