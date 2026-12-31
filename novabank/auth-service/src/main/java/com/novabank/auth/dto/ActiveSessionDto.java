package com.novabank.auth.dto;

import java.time.Instant;
import java.util.UUID;

public record ActiveSessionDto(
        UUID id,
        String deviceInfo,
        String ipAddress,
        Instant createdAt,
        Instant expiresAt,
        boolean current
) {
}
