package com.novabank.auth.dto;

import com.novabank.shared.validation.ValidationRules;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record SignupRequest(
        @NotBlank(message = "First name is required")
        @Pattern(regexp = ValidationRules.NAME_REGEX, message = "First name must be 2-60 characters (letters, spaces, apostrophes, hyphens)")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Pattern(regexp = ValidationRules.NAME_REGEX, message = "Last name must be 2-60 characters (letters, spaces, apostrophes, hyphens)")
        String lastName,

        @NotBlank(message = "Email is required")
        @Email(message = "Valid email address is required")
        @Size(max = 180, message = "Email must be 180 characters or fewer")
        String email,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = ValidationRules.PHONE_REGEX, message = "Phone must be in valid international format (e.g. +14155552671)")
        String phone,

        @NotNull(message = "Date of birth is required")
        @Past(message = "Date of birth must be in the past")
        LocalDate dateOfBirth,

        @NotBlank(message = "Password is required")
        @Pattern(regexp = ValidationRules.PASSWORD_REGEX, message = "Password must be 8-64 characters with uppercase, lowercase, digit, and symbol")
        String password,

        @NotBlank(message = "Password confirmation is required")
        String confirmPassword
) {
}
