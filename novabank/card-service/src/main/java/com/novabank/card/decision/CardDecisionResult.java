package com.novabank.card.decision;

import java.math.BigDecimal;

public record CardDecisionResult(
        String decisionStatus,
        String cardTier,
        BigDecimal creditLimitUsd,
        String reason
) {
    public boolean isApproved() {
        return "APPROVED".equals(decisionStatus);
    }
}
