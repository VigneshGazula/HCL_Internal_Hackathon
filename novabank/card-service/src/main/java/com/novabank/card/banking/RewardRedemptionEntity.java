package com.novabank.card.banking;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reward_redemptions", schema = "card")
public class RewardRedemptionEntity {

    @Id
    private UUID id;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "points_redeemed", nullable = false)
    private long pointsRedeemed;

    @Column(name = "reward_type", nullable = false, length = 60)
    private String rewardType;

    @Column(name = "credit_value_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditValueUsd;

    @Column(name = "redeemed_at", nullable = false)
    private Instant redeemedAt;

    protected RewardRedemptionEntity() {
    }

    public RewardRedemptionEntity(UUID id, UUID cardId, UUID userId, long pointsRedeemed,
                                  String rewardType, BigDecimal creditValueUsd, Instant redeemedAt) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.pointsRedeemed = pointsRedeemed;
        this.rewardType = rewardType;
        this.creditValueUsd = creditValueUsd;
        this.redeemedAt = redeemedAt;
    }

    public UUID getId() { return id; }
    public UUID getCardId() { return cardId; }
    public UUID getUserId() { return userId; }
    public long getPointsRedeemed() { return pointsRedeemed; }
    public String getRewardType() { return rewardType; }
    public BigDecimal getCreditValueUsd() { return creditValueUsd; }
    public Instant getRedeemedAt() { return redeemedAt; }
}
