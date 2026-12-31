package com.novabank.card.controller;

import com.novabank.card.dto.RevealCredentialsResponse;
import com.novabank.card.exception.CardDomainException;
import com.novabank.card.provisioning.CardProvisioningService;
import com.novabank.card.provisioning.CardRepository;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.error.ErrorCode;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Internal endpoint called exclusively by application-service and credit-rating-service (not routed on api-gateway).
 */
@Hidden
@RestController
@RequestMapping("/internal/v1/cards")
public class InternalCardRevealController {

    private final CardProvisioningService provisioningService;
    private final CardRepository cardRepository;
    private final String internalApiKey;

    public InternalCardRevealController(CardProvisioningService provisioningService,
                                        @Value("${app.security.internal-api-key}") String internalApiKey) {
        this(provisioningService, null, internalApiKey);
    }

    @Autowired
    public InternalCardRevealController(CardProvisioningService provisioningService,
                                        CardRepository cardRepository,
                                        @Value("${app.security.internal-api-key}") String internalApiKey) {
        this.provisioningService = provisioningService;
        this.cardRepository = cardRepository;
        this.internalApiKey = internalApiKey;
    }

    public record InternalRevealRequest(String identityDocHash) {
    }

    @PostMapping("/applications/{applicationId}/reveal")
    public ResponseEntity<RevealCredentialsResponse> revealOnce(
            @PathVariable UUID applicationId,
            @RequestBody InternalRevealRequest request,
            @RequestHeader(value = CorrelationIdConstants.INTERNAL_API_KEY_HEADER, required = false) String providedKey,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        checkInternalKey(providedKey);
        return ResponseEntity.ok(provisioningService.revealOnce(applicationId, request.identityDocHash(), correlationId));
    }

    @GetMapping("/users/{userId}/active-count")
    public ResponseEntity<Map<String, Long>> activeCount(
            @PathVariable UUID userId,
            @RequestHeader(value = CorrelationIdConstants.INTERNAL_API_KEY_HEADER, required = false) String providedKey
    ) {
        checkInternalKey(providedKey);
        long count = cardRepository == null ? 0L :
                cardRepository.countByUserIdAndCardStatusIn(userId, List.of("ISSUED", "ACTIVE", "FROZEN"));
        return ResponseEntity.ok(Map.of("activeCount", count));
    }

    private void checkInternalKey(String providedKey) {
        if (providedKey == null || !MessageDigest.isEqual(
                providedKey.getBytes(StandardCharsets.UTF_8),
                internalApiKey.getBytes(StandardCharsets.UTF_8))) {
            throw new CardDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Unauthorized internal call");
        }
    }
}
