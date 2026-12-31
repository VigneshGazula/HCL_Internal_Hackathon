package com.novabank.auth.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record UserProfileResponse(
        UUID id,
        String email,
        String firstName,
        String lastName,
        String phone,
        LocalDate dateOfBirth,
        String addressLine1,
        String addressLine2,
        String city,
        String state,
        String postalCode,
        String country,
        String employerName,
        String employmentType,
        BigDecimal annualSalaryUsd,
        String identityDocType,
        String maskedIdentityDoc,
        String kycStatus,
        String photoDataUrl,
        String role,
        boolean emailVerified,
        Instant createdAt
) {
}
