package com.novabank.application.dto;

import java.time.Instant;
import java.util.UUID;

public record SubmitApplicationResponse(
        UUID applicationId,
        String status,
        Instant submittedAt
) {
}
