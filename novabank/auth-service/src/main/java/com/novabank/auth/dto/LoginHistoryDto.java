package com.novabank.auth.dto;

import java.time.Instant;
import java.util.UUID;

public record LoginHistoryDto(
        UUID id,
        String emailAttempted,
        boolean success,
        String failureReason,
        String ipAddress,
        String userAgent,
        Instant createdAt
) {
}
