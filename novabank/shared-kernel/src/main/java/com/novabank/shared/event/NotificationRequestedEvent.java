package com.novabank.shared.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Emitted by any microservice to trigger an in-app and/or email notification.
 */
public record NotificationRequestedEvent(
        UUID eventId,
        UUID userId,
        String recipientEmail,
        String category,
        String title,
        String message,
        boolean sendEmail,
        Instant occurredAt
) {
    public static final String EVENT_TYPE = "NotificationRequested";
}
