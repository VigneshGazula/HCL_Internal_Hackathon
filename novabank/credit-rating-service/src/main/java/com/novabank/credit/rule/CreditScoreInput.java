package com.novabank.credit.rule;

import java.math.BigDecimal;

public record CreditScoreInput(BigDecimal annualSalaryUsd, int existingCreditCards) {
}
