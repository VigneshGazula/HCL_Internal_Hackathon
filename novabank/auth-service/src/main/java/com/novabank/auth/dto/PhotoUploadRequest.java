package com.novabank.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PhotoUploadRequest(
        @NotBlank(message = "Photo data URL is required")
        @Size(max = 1_500_000, message = "Photo must be smaller than 1MB")
        String photoDataUrl
) {
}
