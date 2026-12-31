package com.novabank.card.decision;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class GoldTierStrategy implements CardTierStrategy {

    @Override
    public boolean supports(int creditScore) {
        return creditScore == 300;
    }

    @Override
    public String tierName() {
        return "GOLD";
    }

    @Override
    public BigDecimal creditLimitUsd() {
        return BigDecimal.valueOf(20_000);
    }
}
