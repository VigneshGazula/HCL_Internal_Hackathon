package com.novabank.card.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record FirstLoginPinChangeRequest(
        @NotBlank(message = "Card number is required")
        String cardNumber,

        @NotBlank(message = "First-time PIN is required")
        @Pattern(regexp = "\\d{4}", message = "First-time PIN must be exactly 4 digits")
        String firstTimePin,

        @NotBlank(message = "Identity document number is required")
        String identityDocNumber,

        @NotBlank(message = "New PIN is required")
        @Pattern(regexp = "\\d{4}", message = "New PIN must be exactly 4 digits")
        String newPin,

        @NotBlank(message = "Confirm PIN is required")
        @Pattern(regexp = "\\d{4}", message = "Confirm PIN must be exactly 4 digits")
        String confirmPin
) {
}
