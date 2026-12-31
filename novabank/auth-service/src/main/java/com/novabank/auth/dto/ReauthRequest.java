package com.novabank.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record ReauthRequest(
        @NotBlank(message = "Password is required")
        String password
) {
}
