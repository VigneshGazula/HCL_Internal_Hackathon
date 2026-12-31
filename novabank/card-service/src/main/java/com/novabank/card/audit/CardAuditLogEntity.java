package com.novabank.card.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "card_audit_logs", schema = "card")
public class CardAuditLogEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false)
    private UUID applicationId;

    @Column(name = "card_id")
    private UUID cardId;

    @Column(nullable = false, length = 60)
    private String action;

    @Column(nullable = false, length = 30)
    private String outcome;

    @Column(length = 500)
    private String details;

    @Column(name = "correlation_id", length = 64)
    private String correlationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected CardAuditLogEntity() {
    }

    public CardAuditLogEntity(UUID id, UUID applicationId, UUID cardId, String action,
                              String outcome, String details, String correlationId, Instant createdAt) {
        this.id = id;
        this.applicationId = applicationId;
        this.cardId = cardId;
        this.action = action;
        this.outcome = outcome;
        this.details = details;
        this.correlationId = correlationId;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public UUID getApplicationId() {
        return applicationId;
    }

    public UUID getCardId() {
        return cardId;
    }

    public String getAction() {
        return action;
    }

    public String getOutcome() {
        return outcome;
    }

    public String getDetails() {
        return details;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
