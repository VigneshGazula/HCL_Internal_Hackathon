package com.novabank.auth.dto;

public record AuthTokenResponse(
        String accessToken,
        long expiresInSeconds,
        String tokenType,
        UserSummaryDto user
) {
}
