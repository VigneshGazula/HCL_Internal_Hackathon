package com.novabank.shared.error;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ApiErrorResponseTest {

    @Test
    void constructsUnifiedErrorWithEmptyFieldErrorsByDefault() {
        ApiErrorResponse response = ApiErrorResponse.of(404, ErrorCode.APPLICATION_NOT_FOUND, "Not found");

        assertThat(response.timestamp()).isNotNull();
        assertThat(response.status()).isEqualTo(404);
        assertThat(response.code()).isEqualTo("APPLICATION_NOT_FOUND");
        assertThat(response.message()).isEqualTo("Not found");
        assertThat(response.fieldErrors()).isEmpty();
    }

    @Test
    void constructsUnifiedErrorWithFieldErrors() {
        ApiErrorResponse response = ApiErrorResponse.of(
                400,
                ErrorCode.VALIDATION_ERROR,
                "Invalid request",
                List.of(new FieldErrorDetail("email", "Must be a valid email"))
        );

        assertThat(response.fieldErrors()).hasSize(1);
        assertThat(response.fieldErrors().getFirst().field()).isEqualTo("email");
    }
}
