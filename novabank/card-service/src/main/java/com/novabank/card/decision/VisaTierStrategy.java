package com.novabank.card.decision;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class VisaTierStrategy implements CardTierStrategy {

    @Override
    public boolean supports(int creditScore) {
        return creditScore == 150;
    }

    @Override
    public String tierName() {
        return "VISA";
    }

    @Override
    public BigDecimal creditLimitUsd() {
        return BigDecimal.valueOf(10_000);
    }
}
