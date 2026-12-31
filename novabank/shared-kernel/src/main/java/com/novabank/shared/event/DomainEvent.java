package com.novabank.shared.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Common envelope for all Kafka domain events in NovaBank.
 */
public record DomainEvent<T>(
        UUID eventId,
        String eventType,
        Instant occurredAt,
        String correlationId,
        T payload
) {
    public static <T> DomainEvent<T> create(String eventType, String correlationId, T payload) {
        return new DomainEvent<>(
                UUID.randomUUID(),
                eventType,
                Instant.now(),
                correlationId,
                payload
        );
    }
}
