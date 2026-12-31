package com.novabank.card.banking;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "limit_increase_requests", schema = "card")
public class LimitIncreaseRequestEntity {

    @Id
    private UUID id;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "current_limit_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentLimitUsd;

    @Column(name = "requested_limit_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal requestedLimitUsd;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "admin_note", length = 255)
    private String adminNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    protected LimitIncreaseRequestEntity() {
    }

    public LimitIncreaseRequestEntity(UUID id, UUID cardId, UUID userId, BigDecimal currentLimitUsd,
                                      BigDecimal requestedLimitUsd, String reason, Instant createdAt) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.currentLimitUsd = currentLimitUsd;
        this.requestedLimitUsd = requestedLimitUsd;
        this.reason = reason;
        this.status = "PENDING";
        this.createdAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getCardId() { return cardId; }
    public UUID getUserId() { return userId; }
    public BigDecimal getCurrentLimitUsd() { return currentLimitUsd; }
    public BigDecimal getRequestedLimitUsd() { return requestedLimitUsd; }
    public String getReason() { return reason; }
    public String getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getReviewedAt() { return reviewedAt; }

    public void review(boolean approved, String adminNote, Instant now) {
        this.status = approved ? "APPROVED" : "REJECTED";
        this.adminNote = adminNote;
        this.reviewedAt = now;
    }
}
