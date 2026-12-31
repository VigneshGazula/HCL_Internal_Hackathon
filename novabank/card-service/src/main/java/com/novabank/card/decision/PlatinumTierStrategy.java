package com.novabank.card.decision;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class PlatinumTierStrategy implements CardTierStrategy {

    @Override
    public boolean supports(int creditScore) {
        return creditScore == 500;
    }

    @Override
    public String tierName() {
        return "PLATINUM";
    }

    @Override
    public BigDecimal creditLimitUsd() {
        return BigDecimal.valueOf(40_000);
    }
}
