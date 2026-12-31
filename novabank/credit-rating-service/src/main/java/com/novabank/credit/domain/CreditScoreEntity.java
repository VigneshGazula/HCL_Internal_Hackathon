package com.novabank.credit.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "credit_scores", schema = "credit_rating")
public class CreditScoreEntity {

    @Id
    private UUID id;

    @Column(name = "identity_doc_hash", nullable = false, unique = true, length = 64)
    private String identityDocHash;

    @Column(nullable = false)
    private int score;

    @Column(name = "rule_applied", nullable = false, length = 80)
    private String ruleApplied;

    @Column(name = "source_application_id", nullable = false)
    private UUID sourceApplicationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CreditScoreEntity() {
    }

    public CreditScoreEntity(UUID id, String identityDocHash, int score, String ruleApplied,
                             UUID sourceApplicationId, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.identityDocHash = identityDocHash;
        this.score = score;
        this.ruleApplied = ruleApplied;
        this.sourceApplicationId = sourceApplicationId;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public UUID getId() {
        return id;
    }

    public String getIdentityDocHash() {
        return identityDocHash;
    }

    public int getScore() {
        return score;
    }

    public String getRuleApplied() {
        return ruleApplied;
    }

    public UUID getSourceApplicationId() {
        return sourceApplicationId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void updateScore(int score, String ruleApplied, UUID sourceApplicationId, Instant updatedAt) {
        this.score = score;
        this.ruleApplied = ruleApplied;
        this.sourceApplicationId = sourceApplicationId;
        this.updatedAt = updatedAt;
    }
}
