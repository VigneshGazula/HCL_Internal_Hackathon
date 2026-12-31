package com.novabank.shared.error;

import java.time.Instant;
import java.util.List;

/**
 * Unified error format returned by every NovaBank service and the API gateway.
 */
public record ApiErrorResponse(
        Instant timestamp,
        int status,
        String code,
        String message,
        List<FieldErrorDetail> fieldErrors
) {
    public ApiErrorResponse {
        fieldErrors = fieldErrors == null ? List.of() : List.copyOf(fieldErrors);
    }

    public static ApiErrorResponse of(int status, ErrorCode code, String message) {
        return new ApiErrorResponse(Instant.now(), status, code.name(), message, List.of());
    }

    public static ApiErrorResponse of(int status, ErrorCode code, String message, List<FieldErrorDetail> fieldErrors) {
        return new ApiErrorResponse(Instant.now(), status, code.name(), message, fieldErrors);
    }
}
