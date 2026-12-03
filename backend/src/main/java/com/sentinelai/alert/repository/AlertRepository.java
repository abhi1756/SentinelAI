package com.sentinelai.alert.repository;

import com.sentinelai.alert.model.AlertStatus;
import com.sentinelai.alert.model.SecurityAlert;
import com.sentinelai.alert.model.Severity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface AlertRepository extends JpaRepository<SecurityAlert, UUID> {
    List<SecurityAlert> findTop50ByOrderByTriggeredAtDesc();
    List<SecurityAlert> findBySeverityOrderByTriggeredAtDesc(Severity severity);
    List<SecurityAlert> findByStatusOrderByTriggeredAtDesc(AlertStatus status);
    long countBySeverity(Severity severity);
    long countByTriggeredAtAfter(Instant since);
}
