package com.sentinelai.telemetry.repository;

import com.sentinelai.telemetry.model.ApiEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface ApiEventRepository extends JpaRepository<ApiEvent, UUID> {
    long countByTimestampAfter(Instant since);
    List<ApiEvent> findTop100ByOrderByTimestampDesc();

    @Query("SELECT COUNT(DISTINCT e.clientHash) FROM ApiEvent e WHERE e.timestamp > :since")
    long countDistinctClientsSince(Instant since);
}
