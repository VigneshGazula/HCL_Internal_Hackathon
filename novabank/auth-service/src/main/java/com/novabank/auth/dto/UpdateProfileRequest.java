package com.novabank.auth.dto;

import com.novabank.shared.validation.ValidationRules;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateProfileRequest(
        @Pattern(regexp = ValidationRules.NAME_REGEX, message = "First name must be 2-60 characters (letters, spaces, apostrophes, hyphens)")
        String firstName,

        @Pattern(regexp = ValidationRules.NAME_REGEX, message = "Last name must be 2-60 characters (letters, spaces, apostrophes, hyphens)")
        String lastName,

        @Pattern(regexp = ValidationRules.PHONE_REGEX, message = "Phone must be in valid international format (e.g. +14155552671)")
        String phone,

        @Past(message = "Date of birth must be in the past")
        LocalDate dateOfBirth,

        @Size(max = 180)
        String addressLine1,

        @Size(max = 180)
        String addressLine2,

        @Size(max = 100)
        String city,

        @Size(max = 100)
        String state,

        @Size(max = 30)
        String postalCode,

        @Size(max = 80)
        String country,

        @Size(max = 150)
        String employerName,

        @Size(max = 30)
        String employmentType,

        @DecimalMin(value = "0.01", message = "Annual salary must be positive")
        BigDecimal annualSalaryUsd,

        String identityDocType,
        String identityDocNumber
) {
}
