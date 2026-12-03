package com.sentinelai.alert.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "security_alerts", indexes = {
    @Index(name = "idx_alert_severity", columnList = "severity"),
    @Index(name = "idx_alert_client_hash", columnList = "clientHash"),
    @Index(name = "idx_alert_triggered_at", columnList = "triggeredAt")
})
public class SecurityAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 64)
    private String clientHash;

    @Column(nullable = false, length = 128)
    private String alertType;

    @Column(nullable = false)
    private double ruleScore;

    @Column(nullable = false)
    private double isolationForestScore;

    @Column(nullable = false)
    private double randomForestProb;

    @Column(nullable = false)
    private double compositeRiskScore;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Severity severity;

    @Column(nullable = false, length = 64)
    private String recommendedAction;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private AlertStatus status = AlertStatus.NEW;

    @Column(nullable = false)
    private Instant triggeredAt = Instant.now();

    public SecurityAlert() {}

    public SecurityAlert(String clientHash, String alertType, double ruleScore, double isolationForestScore,
                         double randomForestProb, double compositeRiskScore, Severity severity,
                         String recommendedAction, String explanation) {
        this.clientHash = clientHash;
        this.alertType = alertType;
        this.ruleScore = ruleScore;
        this.isolationForestScore = isolationForestScore;
        this.randomForestProb = randomForestProb;
        this.compositeRiskScore = compositeRiskScore;
        this.severity = severity;
        this.recommendedAction = recommendedAction;
        this.explanation = explanation;
        this.status = AlertStatus.NEW;
        this.triggeredAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getClientHash() { return clientHash; }
    public void setClientHash(String clientHash) { this.clientHash = clientHash; }

    public String getAlertType() { return alertType; }
    public void setAlertType(String alertType) { this.alertType = alertType; }

    public double getRuleScore() { return ruleScore; }
    public void setRuleScore(double ruleScore) { this.ruleScore = ruleScore; }

    public double getIsolationForestScore() { return isolationForestScore; }
    public void setIsolationForestScore(double isolationForestScore) { this.isolationForestScore = isolationForestScore; }

    public double getRandomForestProb() { return randomForestProb; }
    public void setRandomForestProb(double randomForestProb) { this.randomForestProb = randomForestProb; }

    public double getCompositeRiskScore() { return compositeRiskScore; }
    public void setCompositeRiskScore(double compositeRiskScore) { this.compositeRiskScore = compositeRiskScore; }

    public Severity getSeverity() { return severity; }
    public void setSeverity(Severity severity) { this.severity = severity; }

    public String getRecommendedAction() { return recommendedAction; }
    public void setRecommendedAction(String recommendedAction) { this.recommendedAction = recommendedAction; }

    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }

    public AlertStatus getStatus() { return status; }
    public void setStatus(AlertStatus status) { this.status = status; }

    public Instant getTriggeredAt() { return triggeredAt; }
    public void setTriggeredAt(Instant triggeredAt) { this.triggeredAt = triggeredAt; }
}
