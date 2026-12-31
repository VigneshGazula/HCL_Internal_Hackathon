package com.novabank.application.dto;

import java.time.Instant;
import java.util.UUID;

public record AuditEntryResponse(
        UUID id,
        String action,
        String details,
        Instant createdAt
) {
}
