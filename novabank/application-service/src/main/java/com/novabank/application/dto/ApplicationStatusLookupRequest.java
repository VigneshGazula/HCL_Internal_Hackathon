package com.novabank.application.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record ApplicationStatusLookupRequest(
        @NotNull(message = "Application ID is required")
        UUID applicationId,

        @NotBlank(message = "Identity document number is required")
        String identityDocNumber
) {
}
