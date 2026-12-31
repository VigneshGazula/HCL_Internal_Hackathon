package com.novabank.credit.rule;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CreditScoreEvaluatorTest {

    private final CreditScoreEvaluator evaluator = new CreditScoreEvaluator(List.of(
            new LowSalaryRule(),
            new MediumSalaryRule(),
            new HighSalaryRule(),
            new MultipleCardsRule()
    ));

    @ParameterizedTest(name = "salary={0}, cards={1} -> score={2} ({3})")
    @CsvSource({
            // Rule 1 precedence: 2+ existing cards always yields 300 regardless of salary
            "300000.00, 2, 300, MULTIPLE_EXISTING_CARDS",
            "200000.01, 3, 300, MULTIPLE_EXISTING_CARDS",
            "100000.00, 2, 300, MULTIPLE_EXISTING_CARDS",
            "25000.00,  5, 300, MULTIPLE_EXISTING_CARDS",
            "0.00,      2, 300, MULTIPLE_EXISTING_CARDS",
            // Rule 2: salary strictly > 200,000 -> 500
            "200000.01, 0, 500, HIGH_SALARY",
            "200000.01, 1, 500, HIGH_SALARY",
            "500000.00, 0, 500, HIGH_SALARY",
            // Rule 3: salary from 50,000 to 200,000 inclusive -> 150
            "200000.00, 0, 150, MEDIUM_SALARY",
            "200000.00, 1, 150, MEDIUM_SALARY",
            "125000.00, 1, 150, MEDIUM_SALARY",
            "50000.00,  0, 150, MEDIUM_SALARY",
            "50000.00,  1, 150, MEDIUM_SALARY",
            // Rule 4: salary strictly < 50,000 -> 50
            "49999.99,  0, 50,  LOW_SALARY",
            "49999.99,  1, 50,  LOW_SALARY",
            "0.00,      0, 50,  LOW_SALARY"
    })
    void evaluatesEveryRuleAndBoundaryValue(String salary, int existingCards, int expectedScore, String expectedRule) {
        CreditScoreResult result = evaluator.evaluate(new CreditScoreInput(new BigDecimal(salary), existingCards));

        assertThat(result.score()).isEqualTo(expectedScore);
        assertThat(result.ruleApplied()).isEqualTo(expectedRule);
    }

    @Test
    void supportsAddingNewRuleWithoutEditingExistingOnes() {
        CreditScoreRule vipRule = new CreditScoreRule() {
            @Override
            public int order() {
                return 0;
            }

            @Override
            public String ruleName() {
                return "VIP_OVERRIDE";
            }

            @Override
            public boolean matches(CreditScoreInput input) {
                return input.annualSalaryUsd().compareTo(BigDecimal.valueOf(1_000_000)) >= 0;
            }

            @Override
            public int score() {
                return 600;
            }
        };

        CreditScoreEvaluator extended = new CreditScoreEvaluator(List.of(
                new MultipleCardsRule(),
                new HighSalaryRule(),
                new MediumSalaryRule(),
                new LowSalaryRule(),
                vipRule
        ));

        CreditScoreResult result = extended.evaluate(new CreditScoreInput(BigDecimal.valueOf(1_500_000), 3));
        assertThat(result.score()).isEqualTo(600);
        assertThat(result.ruleApplied()).isEqualTo("VIP_OVERRIDE");
    }
}
