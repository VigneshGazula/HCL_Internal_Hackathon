package com.novabank.auth.dto;

import java.util.UUID;

public record UserSummaryDto(
        UUID id,
        String email,
        String firstName,
        String lastName,
        String role,
        boolean emailVerified,
        String kycStatus,
        String photoDataUrl
) {
}
