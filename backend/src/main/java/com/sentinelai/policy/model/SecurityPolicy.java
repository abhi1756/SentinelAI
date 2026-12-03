package com.sentinelai.policy.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "security_policies")
public class SecurityPolicy {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false, length = 64)
    private String policyName;

    @Column(nullable = false)
    private double mediumThreshold = 40.0;

    @Column(nullable = false)
    private double highThreshold = 70.0;

    @Column(nullable = false)
    private double criticalThreshold = 90.0;

    @Column(nullable = false)
    private boolean enforceMode = false; // default monitor-only

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    public SecurityPolicy() {}

    public SecurityPolicy(String policyName, double mediumThreshold, double highThreshold, double criticalThreshold, boolean enforceMode) {
        this.policyName = policyName;
        this.mediumThreshold = mediumThreshold;
        this.highThreshold = highThreshold;
        this.criticalThreshold = criticalThreshold;
        this.enforceMode = enforceMode;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getPolicyName() { return policyName; }
    public void setPolicyName(String policyName) { this.policyName = policyName; }

    public double getMediumThreshold() { return mediumThreshold; }
    public void setMediumThreshold(double mediumThreshold) { this.mediumThreshold = mediumThreshold; }

    public double getHighThreshold() { return highThreshold; }
    public void setHighThreshold(double highThreshold) { this.highThreshold = highThreshold; }

    public double getCriticalThreshold() { return criticalThreshold; }
    public void setCriticalThreshold(double criticalThreshold) { this.criticalThreshold = criticalThreshold; }

    public boolean isEnforceMode() { return enforceMode; }
    public void setEnforceMode(boolean enforceMode) { this.enforceMode = enforceMode; }

    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
