package com.novabank.shared.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Cross-service audit event (never contains raw PII, PAN, or PIN).
 */
public record AuditEvent(
        UUID eventId,
        String serviceName,
        UUID userId,
        UUID entityId,
        String action,
        String outcome,
        String details,
        String correlationId,
        Instant occurredAt
) {
    public static final String EVENT_TYPE = "AuditRecorded";
}
