package com.novabank.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_audit_logs", schema = "auth")
public class AuthAuditLogEntity {

    @Id
    private UUID id;

    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false, length = 60)
    private String action;

    @Column(nullable = false, length = 30)
    private String outcome;

    @Column(length = 500)
    private String details;

    @Column(name = "ip_address", length = 64)
    private String ipAddress;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected AuthAuditLogEntity() {
    }

    public AuthAuditLogEntity(UUID id, UUID userId, String action, String outcome, String details,
                              String ipAddress, String correlationId, Instant createdAt) {
        this.id = id;
        this.userId = userId;
        this.action = action;
        this.outcome = outcome;
        this.details = details;
        this.ipAddress = ipAddress;
        this.correlationId = correlationId;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getAction() { return action; }
    public String getOutcome() { return outcome; }
    public String getDetails() { return details; }
    public String getIpAddress() { return ipAddress; }
    public String getCorrelationId() { return correlationId; }
    public Instant getCreatedAt() { return createdAt; }
}
