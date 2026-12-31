package com.novabank.credit.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record SeedCreditScoreRequest(
        @NotBlank(message = "Identity document number is required")
        String identityDocNumber,
        @Min(value = 0, message = "Score must be zero or greater")
        @Max(value = 900, message = "Score must be 900 or less")
        int score
) {
}
