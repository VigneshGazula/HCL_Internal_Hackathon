package com.novabank.shared.event;

import java.time.Instant;
import java.util.UUID;

/**
 * Emitted by application-service when an applicant accepts or declines a counter-offered card tier.
 */
public record CardOfferRespondedEvent(
        UUID applicationId,
        UUID userId,
        boolean accepted,
        String offeredCardTier,
        Instant respondedAt
) {
    public static final String EVENT_TYPE = "CardOfferResponded";
}
