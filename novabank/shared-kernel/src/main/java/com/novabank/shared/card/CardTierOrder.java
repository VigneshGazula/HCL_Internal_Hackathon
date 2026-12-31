package com.novabank.shared.card;

import java.math.BigDecimal;
import java.util.Optional;

/**
 * Canonical card tier hierarchy and credit limits for server-side eligibility checks.
 */
public final class CardTierOrder {

    public static final String VISA = "VISA";
    public static final String GOLD = "GOLD";
    public static final String PLATINUM = "PLATINUM";

    private CardTierOrder() {
    }

    public static int rank(String tier) {
        if (tier == null) {
            return 0;
        }
        return switch (tier.trim().toUpperCase()) {
            case VISA -> 1;
            case GOLD -> 2;
            case PLATINUM -> 3;
            default -> 0;
        };
    }

    public static Optional<String> highestEligibleForScore(int score) {
        if (score >= 500) {
            return Optional.of(PLATINUM);
        }
        if (score >= 300) {
            return Optional.of(GOLD);
        }
        if (score >= 150) {
            return Optional.of(VISA);
        }
        return Optional.empty();
    }

    public static BigDecimal defaultLimitForTier(String tier) {
        if (tier == null) {
            return BigDecimal.ZERO;
        }
        return switch (tier.trim().toUpperCase()) {
            case PLATINUM -> new BigDecimal("40000.00");
            case GOLD -> new BigDecimal("20000.00");
            case VISA -> new BigDecimal("10000.00");
            default -> BigDecimal.ZERO;
        };
    }
}
