package com.novabank.card.decision;

import java.math.BigDecimal;

/**
 * Strategy interface mapping a credit score to an approved card tier and credit limit.
 * Adding a new card tier requires only adding a new Spring bean implementing this interface.
 */
public interface CardTierStrategy {

    boolean supports(int creditScore);

    String tierName();

    BigDecimal creditLimitUsd();
}
