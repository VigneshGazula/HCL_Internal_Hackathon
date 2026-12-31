package com.novabank.card.dto;

import java.math.BigDecimal;

public record RevealCredentialsResponse(
        String cardNumber,
        String firstTimePin,
        String cardTier,
        BigDecimal creditLimitUsd,
        int expiryMonth,
        int expiryYear
) {
}
