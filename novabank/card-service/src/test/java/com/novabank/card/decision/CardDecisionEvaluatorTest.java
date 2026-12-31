package com.novabank.card.decision;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CardDecisionEvaluatorTest {

    private final CardDecisionEvaluator evaluator = new CardDecisionEvaluator(List.of(
            new PlatinumTierStrategy(),
            new GoldTierStrategy(),
            new VisaTierStrategy()
    ));

    @Test
    void approvesPlatinumForScore500() {
        CardDecisionResult result = evaluator.decide(500);
        assertThat(result.decisionStatus()).isEqualTo("APPROVED");
        assertThat(result.cardTier()).isEqualTo("PLATINUM");
        assertThat(result.creditLimitUsd()).isEqualByComparingTo(BigDecimal.valueOf(40_000));
    }

    @Test
    void approvesGoldForScore300() {
        CardDecisionResult result = evaluator.decide(300);
        assertThat(result.decisionStatus()).isEqualTo("APPROVED");
        assertThat(result.cardTier()).isEqualTo("GOLD");
        assertThat(result.creditLimitUsd()).isEqualByComparingTo(BigDecimal.valueOf(20_000));
    }

    @Test
    void approvesVisaForScore150() {
        CardDecisionResult result = evaluator.decide(150);
        assertThat(result.decisionStatus()).isEqualTo("APPROVED");
        assertThat(result.cardTier()).isEqualTo("VISA");
        assertThat(result.creditLimitUsd()).isEqualByComparingTo(BigDecimal.valueOf(10_000));
    }

    @ParameterizedTest
    @ValueSource(ints = {50, 0, 100, 250, 400, 650, 750})
    void routesScore50AndAnyOtherPreExistingScoreToDocumentsRequired(int score) {
        CardDecisionResult result = evaluator.decide(score);
        assertThat(result.decisionStatus()).isEqualTo("DOCUMENTS_REQUIRED");
        assertThat(result.cardTier()).isNull();
        assertThat(result.creditLimitUsd()).isNull();
    }
}
