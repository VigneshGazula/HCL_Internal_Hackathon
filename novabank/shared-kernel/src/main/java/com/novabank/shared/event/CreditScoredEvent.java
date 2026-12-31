package com.novabank.shared.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Emitted by credit-rating-service after looking up or computing an applicant's credit score.
 */
public record CreditScoredEvent(
        UUID applicationId,
        String identityDocHash,
        int score,
        String ruleApplied,
        boolean reusedExisting,
        Instant scoredAt,
        UUID userId,
        String preferredCardTier
) {
    public static final String EVENT_TYPE = "CreditScored";

    public CreditScoredEvent(
            UUID applicationId,
            String identityDocHash,
            int score,
            String ruleApplied,
            boolean reusedExisting,
            Instant scoredAt
    ) {
        this(applicationId, identityDocHash, score, ruleApplied, reusedExisting, scoredAt, null, null);
    }
}
