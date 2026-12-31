package com.novabank.application.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ApplicationStatusResponse(
        UUID applicationId,
        String applicantName,
        String maskedIdentity,
        String status,
        Integer creditScore,
        String scoreRuleApplied,
        String cardTier,
        String preferredCardTier,
        String eligibleCardTier,
        String offeredCardTier,
        BigDecimal creditLimitUsd,
        String maskedCardNumber,
        String decisionReason,
        boolean credentialsAvailable,
        boolean credentialsRevealed,
        List<TimelineStep> timeline,
        Instant createdAt,
        Instant updatedAt
) {
    public record TimelineStep(String key, String label, String state) {
    }
}
