package com.novabank.card.dto;

import java.time.Instant;

public record FirstLoginPinChangeResponse(
        String status,
        String cardLast4,
        String cardTier,
        boolean firstLoginComplete,
        Instant changedAt
) {
}
