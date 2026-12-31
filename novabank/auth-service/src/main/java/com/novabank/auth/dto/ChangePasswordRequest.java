package com.novabank.auth.dto;

import com.novabank.shared.validation.ValidationRules;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ChangePasswordRequest(
        @NotBlank(message = "Current password is required")
        String currentPassword,

        @NotBlank(message = "New password is required")
        @Pattern(regexp = ValidationRules.PASSWORD_REGEX, message = "Password must be 8-64 characters with uppercase, lowercase, digit, and symbol")
        String newPassword,

        @NotBlank(message = "Password confirmation is required")
        String confirmPassword
) {
}
