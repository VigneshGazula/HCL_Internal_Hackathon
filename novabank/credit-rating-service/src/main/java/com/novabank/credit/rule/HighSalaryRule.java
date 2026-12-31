package com.novabank.credit.rule;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Rule 2: Annual salary strictly above 200,000 USD -> score 500.
 */
@Component
public class HighSalaryRule implements CreditScoreRule {

    private static final BigDecimal THRESHOLD = BigDecimal.valueOf(200_000);

    @Override
    public int order() {
        return 2;
    }

    @Override
    public String ruleName() {
        return "HIGH_SALARY";
    }

    @Override
    public boolean matches(CreditScoreInput input) {
        return input.annualSalaryUsd() != null && input.annualSalaryUsd().compareTo(THRESHOLD) > 0;
    }

    @Override
    public int score() {
        return 500;
    }
}
