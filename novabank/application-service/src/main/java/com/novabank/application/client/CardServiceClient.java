package com.novabank.application.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.application.dto.RevealedCredentialsResponse;
import com.novabank.application.exception.ApplicationDomainException;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.error.ApiErrorResponse;
import com.novabank.shared.error.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import java.util.Map;
import java.util.UUID;

@Component
public class CardServiceClient {

    private final RestClient restClient;
    private final String internalApiKey;
    private final ObjectMapper objectMapper;

    public CardServiceClient(RestClient cardServiceRestClient,
                             @Value("${app.security.internal-api-key}") String internalApiKey,
                             ObjectMapper objectMapper) {
        this.restClient = cardServiceRestClient;
        this.internalApiKey = internalApiKey;
        this.objectMapper = objectMapper;
    }

    public RevealedCredentialsResponse revealOnce(UUID applicationId, String identityDocHash, String correlationId) {
        try {
            return restClient.post()
                    .uri("/internal/v1/cards/applications/{applicationId}/reveal", applicationId)
                    .contentType(MediaType.APPLICATION_JSON)
                    .header(CorrelationIdConstants.INTERNAL_API_KEY_HEADER, internalApiKey)
                    .header(CorrelationIdConstants.CORRELATION_ID_HEADER, correlationId == null ? "" : correlationId)
                    .body(Map.of("identityDocHash", identityDocHash))
                    .retrieve()
                    .body(RevealedCredentialsResponse.class);
        } catch (RestClientResponseException ex) {
            ErrorCode code = ErrorCode.SERVICE_UNAVAILABLE;
            String message = "Unable to reveal card credentials";
            try {
                ApiErrorResponse parsed = objectMapper.readValue(ex.getResponseBodyAsString(), ApiErrorResponse.class);
                code = ErrorCode.valueOf(parsed.code());
                message = parsed.message();
            } catch (Exception ignored) {
                // Keep fallback error code/message
            }
            HttpStatus status = HttpStatus.resolve(ex.getStatusCode().value());
            throw new ApplicationDomainException(
                    status == null ? HttpStatus.BAD_GATEWAY : status,
                    code,
                    message
            );
        }
    }
}
