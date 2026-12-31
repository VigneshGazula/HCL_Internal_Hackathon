package com.novabank.card.decision;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "card_decisions", schema = "card")
public class CardDecisionEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false, unique = true)
    private UUID applicationId;

    @Column(name = "identity_doc_hash", nullable = false, length = 64)
    private String identityDocHash;

    @Column(name = "credit_score", nullable = false)
    private int creditScore;

    @Column(name = "decision_status", nullable = false, length = 30)
    private String decisionStatus;

    @Column(name = "card_tier", length = 30)
    private String cardTier;

    @Column(name = "credit_limit_usd", precision = 12, scale = 2)
    private BigDecimal creditLimitUsd;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "preferred_card_tier", length = 30)
    private String preferredCardTier;

    @Column(name = "eligible_card_tier", length = 30)
    private String eligibleCardTier;

    @Column(name = "offered_card_tier", length = 30)
    private String offeredCardTier;

    protected CardDecisionEntity() {
    }

    public CardDecisionEntity(UUID id, UUID applicationId, String identityDocHash, int creditScore,
                              String decisionStatus, String cardTier, BigDecimal creditLimitUsd,
                              String reason, Instant createdAt) {
        this(id, applicationId, identityDocHash, creditScore, decisionStatus, cardTier, creditLimitUsd, reason, createdAt, null, null, cardTier, null);
    }

    public CardDecisionEntity(UUID id, UUID applicationId, String identityDocHash, int creditScore,
                              String decisionStatus, String cardTier, BigDecimal creditLimitUsd,
                              String reason, Instant createdAt, UUID userId,
                              String preferredCardTier, String eligibleCardTier, String offeredCardTier) {
        this.id = id;
        this.applicationId = applicationId;
        this.identityDocHash = identityDocHash;
        this.creditScore = creditScore;
        this.decisionStatus = decisionStatus;
        this.cardTier = cardTier;
        this.creditLimitUsd = creditLimitUsd;
        this.reason = reason;
        this.createdAt = createdAt;
        this.userId = userId;
        this.preferredCardTier = preferredCardTier;
        this.eligibleCardTier = eligibleCardTier;
        this.offeredCardTier = offeredCardTier;
    }

    public UUID getId() {
        return id;
    }

    public UUID getApplicationId() {
        return applicationId;
    }

    public String getIdentityDocHash() {
        return identityDocHash;
    }

    public int getCreditScore() {
        return creditScore;
    }

    public String getDecisionStatus() {
        return decisionStatus;
    }

    public String getCardTier() {
        return cardTier;
    }

    public BigDecimal getCreditLimitUsd() {
        return creditLimitUsd;
    }

    public String getReason() {
        return reason;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public UUID getUserId() {
        return userId;
    }

    public String getPreferredCardTier() {
        return preferredCardTier;
    }

    public String getEligibleCardTier() {
        return eligibleCardTier;
    }

    public String getOfferedCardTier() {
        return offeredCardTier;
    }

    public void acceptOffer(String cardTier, BigDecimal creditLimitUsd, String reason) {
        this.decisionStatus = "APPROVED";
        this.cardTier = cardTier;
        this.creditLimitUsd = creditLimitUsd;
        this.reason = reason;
    }

    public void declineOffer(String reason) {
        this.decisionStatus = "DECLINED_BY_USER";
        this.reason = reason;
    }
}
