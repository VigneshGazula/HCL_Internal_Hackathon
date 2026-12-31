package com.novabank.credit.rule;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Rule 4: Annual salary strictly below 50,000 USD -> score 50.
 */
@Component
public class LowSalaryRule implements CreditScoreRule {

    private static final BigDecimal THRESHOLD = BigDecimal.valueOf(50_000);

    @Override
    public int order() {
        return 4;
    }

    @Override
    public String ruleName() {
        return "LOW_SALARY";
    }

    @Override
    public boolean matches(CreditScoreInput input) {
        return input.annualSalaryUsd() != null && input.annualSalaryUsd().compareTo(THRESHOLD) < 0;
    }

    @Override
    public int score() {
        return 50;
    }
}
