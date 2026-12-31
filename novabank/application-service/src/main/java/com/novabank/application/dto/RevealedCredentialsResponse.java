package com.novabank.application.dto;

import java.math.BigDecimal;

public record RevealedCredentialsResponse(
        String cardNumber,
        String firstTimePin,
        String cardTier,
        BigDecimal creditLimitUsd,
        int expiryMonth,
        int expiryYear
) {
}
