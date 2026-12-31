package com.novabank.shared.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Emitted by application-service when a valid credit card application is submitted.
 * Contains no raw PII (identity document is represented only by its keyed HMAC hash).
 */
public record ApplicationSubmittedEvent(
        UUID applicationId,
        String identityDocHash,
        BigDecimal annualSalaryUsd,
        int existingCreditCards,
        String employmentType,
        Instant submittedAt,
        UUID userId,
        String preferredCardTier
) {
    public static final String EVENT_TYPE = "ApplicationSubmitted";

    public ApplicationSubmittedEvent(
            UUID applicationId,
            String identityDocHash,
            BigDecimal annualSalaryUsd,
            int existingCreditCards,
            String employmentType,
            Instant submittedAt
    ) {
        this(applicationId, identityDocHash, annualSalaryUsd, existingCreditCards, employmentType, submittedAt, null, null);
    }
}
