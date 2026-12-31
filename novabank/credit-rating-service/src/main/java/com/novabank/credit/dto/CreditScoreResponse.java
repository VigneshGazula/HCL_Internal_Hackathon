package com.novabank.credit.dto;

import java.time.Instant;
import java.util.UUID;

public record CreditScoreResponse(
        UUID applicationId,
        int score,
        String ruleApplied,
        boolean reusedExisting,
        Instant scoredAt
) {
}
