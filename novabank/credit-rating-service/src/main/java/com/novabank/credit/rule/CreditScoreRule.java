package com.novabank.credit.rule;

/**
 * Strategy interface for credit score calculation rules.
 * Adding a new rule requires only creating a new Spring bean implementing this interface.
 */
public interface CreditScoreRule {

    int order();

    String ruleName();

    boolean matches(CreditScoreInput input);

    int score();
}
