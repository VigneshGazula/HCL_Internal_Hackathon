package com.novabank.application.dto;

import jakarta.validation.constraints.NotBlank;

public record RevealRequest(
        @NotBlank(message = "Identity document number is required")
        String identityDocNumber
) {
}
