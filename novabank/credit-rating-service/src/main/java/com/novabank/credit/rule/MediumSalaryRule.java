package com.novabank.credit.rule;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Rule 3: Annual salary from 50,000 to 200,000 USD inclusive -> score 150.
 */
@Component
public class MediumSalaryRule implements CreditScoreRule {

    private static final BigDecimal MIN_THRESHOLD = BigDecimal.valueOf(50_000);
    private static final BigDecimal MAX_THRESHOLD = BigDecimal.valueOf(200_000);

    @Override
    public int order() {
        return 3;
    }

    @Override
    public String ruleName() {
        return "MEDIUM_SALARY";
    }

    @Override
    public boolean matches(CreditScoreInput input) {
        if (input.annualSalaryUsd() == null) {
            return false;
        }
        return input.annualSalaryUsd().compareTo(MIN_THRESHOLD) >= 0
                && input.annualSalaryUsd().compareTo(MAX_THRESHOLD) <= 0;
    }

    @Override
    public int score() {
        return 150;
    }
}
