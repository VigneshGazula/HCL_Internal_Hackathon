package com.novabank.application.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "application_audit_logs", schema = "application")
public class ApplicationAuditLogEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(nullable = false, length = 60)
    private String action;

    @Column(length = 500)
    private String details;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ApplicationAuditLogEntity() {
    }

    public ApplicationAuditLogEntity(UUID id, UUID applicationId, String action,
                                     String details, String correlationId, Instant createdAt) {
        this.id = id;
        this.applicationId = applicationId;
        this.action = action;
        this.details = details;
        this.correlationId = correlationId;
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public String getAction() { return action; }
    public String getDetails() { return details; }
    public String getCorrelationId() { return correlationId; }
    public Instant getCreatedAt() { return createdAt; }
}
