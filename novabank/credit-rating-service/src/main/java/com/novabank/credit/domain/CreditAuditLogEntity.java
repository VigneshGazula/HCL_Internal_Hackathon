package com.novabank.credit.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "credit_audit_logs", schema = "credit_rating")
public class CreditAuditLogEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "identity_doc_hash", nullable = false, length = 64)
    private String identityDocHash;

    @Column(nullable = false, length = 60)
    private String action;

    @Column(nullable = false)
    private int score;

    @Column(name = "rule_applied", nullable = false, length = 80)
    private String ruleApplied;

    @Column(name = "reused_existing", nullable = false)
    private boolean reusedExisting;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected CreditAuditLogEntity() {
    }

    public CreditAuditLogEntity(UUID id, UUID applicationId, String identityDocHash, String action,
                                int score, String ruleApplied, boolean reusedExisting,
                                String correlationId, Instant createdAt) {
        this.id = id;
        this.applicationId = applicationId;
        this.identityDocHash = identityDocHash;
        this.action = action;
        this.score = score;
        this.ruleApplied = ruleApplied;
        this.reusedExisting = reusedExisting;
        this.correlationId = correlationId;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getApplicationId() {
        return applicationId;
    }

    public String getAction() {
        return action;
    }

    public int getScore() {
        return score;
    }

    public String getRuleApplied() {
        return ruleApplied;
    }

    public boolean isReusedExisting() {
        return reusedExisting;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
