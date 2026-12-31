package com.novabank.credit.rule;

import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

/**
 * Evaluates registered {@link CreditScoreRule} strategies in ascending order of precedence.
 */
@Component
public class CreditScoreEvaluator {

    private final List<CreditScoreRule> orderedRules;

    public CreditScoreEvaluator(List<CreditScoreRule> rules) {
        this.orderedRules = rules.stream()
                .sorted(Comparator.comparingInt(CreditScoreRule::order))
                .toList();
    }

    public CreditScoreResult evaluate(CreditScoreInput input) {
        return orderedRules.stream()
                .filter(rule -> rule.matches(input))
                .findFirst()
                .map(rule -> new CreditScoreResult(rule.score(), rule.ruleName()))
                .orElseThrow(() -> new IllegalStateException("No credit score rule matched input"));
    }
}
