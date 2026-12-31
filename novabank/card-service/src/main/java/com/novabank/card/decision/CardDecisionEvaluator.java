package com.novabank.card.decision;

import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Evaluates registered {@link CardTierStrategy} beans against a credit score.
 * Score 50 or any unrecognized pre-existing score routes to DOCUMENTS_REQUIRED.
 */
@Component
public class CardDecisionEvaluator {

    public static final String STATUS_APPROVED = "APPROVED";
    public static final String STATUS_DOCUMENTS_REQUIRED = "DOCUMENTS_REQUIRED";

    private final List<CardTierStrategy> strategies;

    public CardDecisionEvaluator(List<CardTierStrategy> strategies) {
        this.strategies = List.copyOf(strategies);
    }

    public CardDecisionResult decide(int creditScore) {
        return strategies.stream()
                .filter(strategy -> strategy.supports(creditScore))
                .findFirst()
                .map(strategy -> new CardDecisionResult(
                        STATUS_APPROVED,
                        strategy.tierName(),
                        strategy.creditLimitUsd(),
                        "Approved for " + strategy.tierName() + " tier based on credit score " + creditScore
                ))
                .orElseGet(() -> new CardDecisionResult(
                        STATUS_DOCUMENTS_REQUIRED,
                        null,
                        null,
                        creditScore == 50
                                ? "Additional documents required for credit score 50"
                                : "Pre-existing credit score " + creditScore + " requires manual document review"
                ));
    }
}
