package com.novabank.application.dto;

import com.novabank.application.domain.EmploymentType;
import com.novabank.application.domain.IdentityDocType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record SubmitApplicationRequest(
        @NotBlank(message = "First name is required")
        @Size(max = 80, message = "First name must be at most 80 characters")
        String firstName,

        @NotBlank(message = "Last name is required")
        @Size(max = 80, message = "Last name must be at most 80 characters")
        String lastName,

        @NotNull(message = "Date of birth is required")
        @Past(message = "Date of birth must be in the past")
        LocalDate dateOfBirth,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 180)
        String email,

        @NotBlank(message = "Phone number is required")
        @Pattern(regexp = "^[+0-9()\\-\\s]{7,25}$", message = "Phone number format is invalid")
        String phone,

        @NotBlank(message = "Address line 1 is required")
        @Size(max = 180)
        String addressLine1,

        @Size(max = 180)
        String addressLine2,

        @NotBlank(message = "City is required")
        @Size(max = 100)
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100)
        String state,

        @NotBlank(message = "Postal code is required")
        @Size(max = 30)
        String postalCode,

        @NotBlank(message = "Country is required")
        @Size(max = 80)
        String country,

        @NotBlank(message = "Employer name is required")
        @Size(max = 150)
        String employerName,

        @NotNull(message = "Employment type is required")
        EmploymentType employmentType,

        @NotNull(message = "Annual salary is required")
        @DecimalMin(value = "0.00", message = "Annual salary must be zero or greater")
        BigDecimal annualSalaryUsd,

        @Min(value = 0, message = "Existing credit cards must be zero or greater")
        @Max(value = 50, message = "Existing credit cards value is unrealistically high")
        int existingCreditCards,

        @NotNull(message = "Identity document type is required")
        IdentityDocType identityDocType,

        @NotBlank(message = "Identity document number is required")
        @Size(min = 5, max = 40, message = "Identity document number must be between 5 and 40 characters")
        String identityDocNumber,

        String preferredCardTier
) {
    public SubmitApplicationRequest(
            String firstName, String lastName, LocalDate dateOfBirth, String email, String phone,
            String addressLine1, String addressLine2, String city, String state, String postalCode,
            String country, String employerName, EmploymentType employmentType, BigDecimal annualSalaryUsd,
            int existingCreditCards, IdentityDocType identityDocType, String identityDocNumber
    ) {
        this(firstName, lastName, dateOfBirth, email, phone, addressLine1, addressLine2, city, state,
                postalCode, country, employerName, employmentType, annualSalaryUsd, existingCreditCards,
                identityDocType, identityDocNumber, null);
    }
}
