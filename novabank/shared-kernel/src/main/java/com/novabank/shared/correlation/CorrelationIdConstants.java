package com.novabank.shared.correlation;

public final class CorrelationIdConstants {

    public static final String CORRELATION_ID_HEADER = "X-Correlation-Id";
    public static final String INTERNAL_API_KEY_HEADER = "X-Internal-Api-Key";
    public static final String MDC_KEY = "correlationId";

    private CorrelationIdConstants() {
    }
}
