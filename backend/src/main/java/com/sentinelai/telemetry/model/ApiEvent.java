package com.sentinelai.telemetry.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "api_events", indexes = {
    @Index(name = "idx_event_client_hash", columnList = "clientHash"),
    @Index(name = "idx_event_timestamp", columnList = "timestamp")
})
public class ApiEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 64)
    private String clientHash;

    @Column(nullable = false, length = 16)
    private String method;

    @Column(nullable = false, length = 256)
    private String uriTemplate;

    @Column(nullable = false)
    private int responseStatus;

    @Column(nullable = false)
    private long responseTimeMs;

    @Column(nullable = false)
    private Instant timestamp;

    public ApiEvent() {}

    public ApiEvent(String clientHash, String method, String uriTemplate, int responseStatus, long responseTimeMs, Instant timestamp) {
        this.clientHash = clientHash;
        this.method = method;
        this.uriTemplate = uriTemplate;
        this.responseStatus = responseStatus;
        this.responseTimeMs = responseTimeMs;
        this.timestamp = timestamp;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getClientHash() { return clientHash; }
    public void setClientHash(String clientHash) { this.clientHash = clientHash; }

    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public String getUriTemplate() { return uriTemplate; }
    public void setUriTemplate(String uriTemplate) { this.uriTemplate = uriTemplate; }

    public int getResponseStatus() { return responseStatus; }
    public void setResponseStatus(int responseStatus) { this.responseStatus = responseStatus; }

    public long getResponseTimeMs() { return responseTimeMs; }
    public void setResponseTimeMs(long responseTimeMs) { this.responseTimeMs = responseTimeMs; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }
}
