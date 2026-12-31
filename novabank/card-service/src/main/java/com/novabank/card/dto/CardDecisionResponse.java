package com.novabank.card.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record CardDecisionResponse(
        UUID applicationId,
        String decisionStatus,
        String cardTier,
        BigDecimal creditLimitUsd,
        String cardLast4,
        boolean credentialsRevealed,
        boolean firstLoginComplete,
        boolean locked,
        String reason,
        Instant decidedAt
) {
}
