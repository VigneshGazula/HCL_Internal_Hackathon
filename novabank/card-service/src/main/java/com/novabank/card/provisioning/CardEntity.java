package com.novabank.card.provisioning;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "cards", schema = "card")
public class CardEntity {

    @Id
    private UUID id;

    @Column(name = "application_id", nullable = false, unique = true)
    private UUID applicationId;

    @Column(name = "decision_id", nullable = false)
    private UUID decisionId;

    @Column(name = "identity_doc_hash", nullable = false, length = 64)
    private String identityDocHash;

    @Column(name = "card_number_encrypted", nullable = false)
    private String cardNumberEncrypted;

    @Column(name = "card_number_hash", nullable = false, unique = true, length = 64)
    private String cardNumberHash;

    @Column(name = "card_last4", nullable = false, length = 4)
    private String cardLast4;

    @Column(name = "card_tier", nullable = false, length = 30)
    private String cardTier;

    @Column(name = "credit_limit_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditLimitUsd;

    @Column(name = "pin_hash", nullable = false, length = 100)
    private String pinHash;

    @Column(name = "first_time_pin_encrypted")
    private String firstTimePinEncrypted;

    @Column(name = "credentials_revealed", nullable = false)
    private boolean credentialsRevealed;

    @Column(name = "revealed_at")
    private Instant revealedAt;

    @Column(name = "first_login_complete", nullable = false)
    private boolean firstLoginComplete;

    @Column(name = "failed_pin_attempts", nullable = false)
    private int failedPinAttempts;

    @Column(nullable = false)
    private boolean locked;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "expiry_month", nullable = false)
    private int expiryMonth;

    @Column(name = "expiry_year", nullable = false)
    private int expiryYear;

    @Column(name = "card_status", nullable = false, length = 30)
    private String cardStatus;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "current_balance_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentBalanceUsd = BigDecimal.ZERO;

    @Column(name = "daily_spend_limit_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal dailySpendLimitUsd = new BigDecimal("5000.00");

    @Column(name = "monthly_spend_limit_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlySpendLimitUsd = new BigDecimal("15000.00");

    @Column(name = "online_enabled", nullable = false)
    private boolean onlineEnabled = true;

    @Column(name = "international_enabled", nullable = false)
    private boolean internationalEnabled = true;

    @Column(nullable = false)
    private boolean frozen = false;

    @Column(name = "reward_points", nullable = false)
    private long rewardPoints = 0L;

    @Column(name = "statement_due_date")
    private LocalDate statementDueDate;

    @Column(name = "minimum_due_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal minimumDueUsd = BigDecimal.ZERO;

    protected CardEntity() {
    }

    public CardEntity(UUID id, UUID applicationId, UUID decisionId, String identityDocHash,
                      String cardNumberEncrypted, String cardNumberHash, String cardLast4,
                      String cardTier, BigDecimal creditLimitUsd, String pinHash,
                      String firstTimePinEncrypted, int expiryMonth, int expiryYear,
                      Instant createdAt) {
        this.id = id;
        this.applicationId = applicationId;
        this.decisionId = decisionId;
        this.identityDocHash = identityDocHash;
        this.cardNumberEncrypted = cardNumberEncrypted;
        this.cardNumberHash = cardNumberHash;
        this.cardLast4 = cardLast4;
        this.cardTier = cardTier;
        this.creditLimitUsd = creditLimitUsd;
        this.pinHash = pinHash;
        this.firstTimePinEncrypted = firstTimePinEncrypted;
        this.credentialsRevealed = false;
        this.firstLoginComplete = false;
        this.failedPinAttempts = 0;
        this.locked = false;
        this.expiryMonth = expiryMonth;
        this.expiryYear = expiryYear;
        this.cardStatus = "ISSUED";
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
    }

    public UUID getId() { return id; }
    public UUID getApplicationId() { return applicationId; }
    public UUID getDecisionId() { return decisionId; }
    public String getIdentityDocHash() { return identityDocHash; }
    public String getCardNumberEncrypted() { return cardNumberEncrypted; }
    public String getCardNumberHash() { return cardNumberHash; }
    public String getCardLast4() { return cardLast4; }
    public String getCardTier() { return cardTier; }
    public BigDecimal getCreditLimitUsd() { return creditLimitUsd; }
    public String getPinHash() { return pinHash; }
    public String getFirstTimePinEncrypted() { return firstTimePinEncrypted; }
    public boolean isCredentialsRevealed() { return credentialsRevealed; }
    public Instant getRevealedAt() { return revealedAt; }
    public boolean isFirstLoginComplete() { return firstLoginComplete; }
    public int getFailedPinAttempts() { return failedPinAttempts; }
    public boolean isLocked() { return locked; }
    public Instant getLockedAt() { return lockedAt; }
    public int getExpiryMonth() { return expiryMonth; }
    public int getExpiryYear() { return expiryYear; }
    public String getCardStatus() { return cardStatus; }

    public void markCredentialsRevealed(Instant now) {
        this.credentialsRevealed = true;
        this.revealedAt = now;
        this.firstTimePinEncrypted = null; // Wipe temporary PIN after one-time reveal
        this.updatedAt = now;
    }

    public void recordFailedAttempt(int maxAttempts, Instant now) {
        this.failedPinAttempts += 1;
        this.updatedAt = now;
        if (this.failedPinAttempts >= maxAttempts) {
            this.locked = true;
            this.lockedAt = now;
            this.cardStatus = "LOCKED";
        }
    }

    public void completeFirstLogin(String newPinHash, Instant now) {
        this.pinHash = newPinHash;
        this.firstTimePinEncrypted = null;
        this.firstLoginComplete = true;
        this.failedPinAttempts = 0;
        this.cardStatus = "ACTIVE";
        this.updatedAt = now;
    }

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public BigDecimal getCurrentBalanceUsd() { return currentBalanceUsd; }
    public BigDecimal getDailySpendLimitUsd() { return dailySpendLimitUsd; }
    public BigDecimal getMonthlySpendLimitUsd() { return monthlySpendLimitUsd; }
    public boolean isOnlineEnabled() { return onlineEnabled; }
    public boolean isInternationalEnabled() { return internationalEnabled; }
    public boolean isFrozen() { return frozen; }
    public long getRewardPoints() { return rewardPoints; }
    public LocalDate getStatementDueDate() { return statementDueDate; }
    public BigDecimal getMinimumDueUsd() { return minimumDueUsd; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void freeze(Instant now) {
        this.frozen = true;
        if ("ACTIVE".equals(this.cardStatus)) {
            this.cardStatus = "FROZEN";
        }
        this.updatedAt = now;
    }

    public void unfreeze(Instant now) {
        this.frozen = false;
        if ("FROZEN".equals(this.cardStatus)) {
            this.cardStatus = "ACTIVE";
        }
        this.updatedAt = now;
    }

    public void reportLost(Instant now) {
        this.cardStatus = "LOST";
        this.frozen = true;
        this.updatedAt = now;
    }

    public void markReplaced(Instant now) {
        this.cardStatus = "REPLACED";
        this.frozen = true;
        this.updatedAt = now;
    }

    public void updatePin(String newPinHash, Instant now) {
        this.pinHash = newPinHash;
        this.updatedAt = now;
    }

    public void updateControls(BigDecimal dailyLimit, BigDecimal monthlyLimit, boolean onlineEnabled, boolean internationalEnabled, Instant now) {
        this.dailySpendLimitUsd = dailyLimit;
        this.monthlySpendLimitUsd = monthlyLimit;
        this.onlineEnabled = onlineEnabled;
        this.internationalEnabled = internationalEnabled;
        this.updatedAt = now;
    }

    public void seedStatementState(BigDecimal balance, BigDecimal minDue, LocalDate dueDate, long rewardPoints, Instant now) {
        this.currentBalanceUsd = balance;
        this.minimumDueUsd = minDue;
        this.statementDueDate = dueDate;
        this.rewardPoints = rewardPoints;
        this.updatedAt = now;
    }

    public void applyPayment(BigDecimal amount, Instant now) {
        this.currentBalanceUsd = this.currentBalanceUsd.subtract(amount).max(BigDecimal.ZERO);
        this.minimumDueUsd = this.minimumDueUsd.subtract(amount).max(BigDecimal.ZERO);
        this.updatedAt = now;
    }

    public void redeemRewards(long points, BigDecimal creditValue, Instant now) {
        this.rewardPoints = Math.max(0, this.rewardPoints - points);
        if (creditValue != null && creditValue.compareTo(BigDecimal.ZERO) > 0) {
            this.currentBalanceUsd = this.currentBalanceUsd.subtract(creditValue).max(BigDecimal.ZERO);
        }
        this.updatedAt = now;
    }

    public void updateCreditLimit(BigDecimal newLimit, Instant now) {
        this.creditLimitUsd = newLimit;
        this.updatedAt = now;
    }
}
