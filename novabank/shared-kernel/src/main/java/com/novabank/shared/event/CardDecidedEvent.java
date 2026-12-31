package com.novabank.shared.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Emitted by card-service after applying card tier decision rules to a credit score.
 * Contains no raw card number or PIN.
 */
public record CardDecidedEvent(
        UUID applicationId,
        String decisionStatus,
        String cardTier,
        BigDecimal creditLimitUsd,
        String cardLast4,
        String reason,
        Instant decidedAt,
        UUID userId,
        String eligibleCardTier,
        String offeredCardTier
) {
    public static final String EVENT_TYPE = "CardDecided";

    public CardDecidedEvent(
            UUID applicationId,
            String decisionStatus,
            String cardTier,
            BigDecimal creditLimitUsd,
            String cardLast4,
            String reason,
            Instant decidedAt
    ) {
        this(applicationId, decisionStatus, cardTier, creditLimitUsd, cardLast4, reason, decidedAt, null, cardTier, null);
    }
}
