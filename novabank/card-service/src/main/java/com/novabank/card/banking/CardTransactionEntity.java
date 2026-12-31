package com.novabank.card.banking;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "card_transactions", schema = "card")
public class CardTransactionEntity {

    @Id
    private UUID id;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "user_id")
    private UUID userId;

    @Column(nullable = false, length = 120)
    private String merchant;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(name = "amount_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountUsd;

    @Column(name = "tx_type", nullable = false, length = 30)
    private String txType;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(length = 255)
    private String description;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    protected CardTransactionEntity() {
    }

    public CardTransactionEntity(UUID id, UUID cardId, UUID userId, String merchant, String category,
                                 BigDecimal amountUsd, String txType, String status, String description, Instant occurredAt) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.merchant = merchant;
        this.category = category;
        this.amountUsd = amountUsd;
        this.txType = txType;
        this.status = status;
        this.description = description;
        this.occurredAt = occurredAt;
    }

    public UUID getId() { return id; }
    public UUID getCardId() { return cardId; }
    public UUID getUserId() { return userId; }
    public String getMerchant() { return merchant; }
    public String getCategory() { return category; }
    public BigDecimal getAmountUsd() { return amountUsd; }
    public String getTxType() { return txType; }
    public String getStatus() { return status; }
    public String getDescription() { return description; }
    public Instant getOccurredAt() { return occurredAt; }
}
