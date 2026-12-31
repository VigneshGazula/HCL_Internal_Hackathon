package com.novabank.credit.rule;

import org.springframework.stereotype.Component;

/**
 * Rule 1 (highest precedence): 2 or more existing credit cards -> score 300.
 */
@Component
public class MultipleCardsRule implements CreditScoreRule {

    @Override
    public int order() {
        return 1;
    }

    @Override
    public String ruleName() {
        return "MULTIPLE_EXISTING_CARDS";
    }

    @Override
    public boolean matches(CreditScoreInput input) {
        return input.existingCreditCards() >= 2;
    }

    @Override
    public int score() {
        return 300;
    }
}
