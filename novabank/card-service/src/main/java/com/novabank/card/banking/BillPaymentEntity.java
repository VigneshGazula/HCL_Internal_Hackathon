package com.novabank.card.banking;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "bill_payments", schema = "card")
public class BillPaymentEntity {

    @Id
    private UUID id;

    @Column(name = "card_id", nullable = false)
    private UUID cardId;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "amount_usd", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountUsd;

    @Column(name = "payment_type", nullable = false, length = 30)
    private String paymentType;

    @Column(name = "paid_at", nullable = false)
    private Instant paidAt;

    protected BillPaymentEntity() {
    }

    public BillPaymentEntity(UUID id, UUID cardId, UUID userId, BigDecimal amountUsd, String paymentType, Instant paidAt) {
        this.id = id;
        this.cardId = cardId;
        this.userId = userId;
        this.amountUsd = amountUsd;
        this.paymentType = paymentType;
        this.paidAt = paidAt;
    }

    public UUID getId() { return id; }
    public UUID getCardId() { return cardId; }
    public UUID getUserId() { return userId; }
    public BigDecimal getAmountUsd() { return amountUsd; }
    public String getPaymentType() { return paymentType; }
    public Instant getPaidAt() { return paidAt; }
}
