package com.novabank.credit.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.UUID;

@Component
public class CardServiceInternalClient {

    private static final Logger log = LoggerFactory.getLogger(CardServiceInternalClient.class);

    private final RestClient restClient;
    private final String internalApiKey;

    public CardServiceInternalClient(
            @Value("${app.card-service.base-url:http://localhost:8083}") String baseUrl,
            @Value("${app.security.internal-api-key:change_me_internal_service_key}") String internalApiKey
    ) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
        this.internalApiKey = internalApiKey;
    }

    @SuppressWarnings("unchecked")
    public int getActiveCardCount(UUID userId) {
        if (userId == null) {
            return 0;
        }
        try {
            ResponseEntity<Map> resp = restClient.get()
                    .uri("/internal/v1/cards/users/{userId}/active-count", userId)
                    .header("X-Internal-Api-Key", internalApiKey)
                    .retrieve()
                    .toEntity(Map.class);
            if (resp.getBody() != null && resp.getBody().get("activeCount") instanceof Number n) {
                return n.intValue();
            }
        } catch (Exception ex) {
            log.warn("Unable to query active NovaBank card count for userId={}: {}", userId, ex.getMessage());
        }
        return 0;
    }
}
