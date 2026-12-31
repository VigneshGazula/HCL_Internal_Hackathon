package com.novabank.card.controller;

import com.novabank.card.activation.CardActivationService;
import com.novabank.card.decision.CardDecisionService;
import com.novabank.card.dto.CardDecisionResponse;
import com.novabank.card.dto.FirstLoginPinChangeRequest;
import com.novabank.card.dto.FirstLoginPinChangeResponse;
import com.novabank.shared.correlation.CorrelationIdConstants;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collection;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cards")
@Tag(name = "Cards", description = "Card decision status and first-login PIN change APIs")
public class CardController {

    private final CardDecisionService decisionService;
    private final CardActivationService activationService;

    public CardController(CardDecisionService decisionService, CardActivationService activationService) {
        this.decisionService = decisionService;
        this.activationService = activationService;
    }

    @GetMapping("/decisions/by-application/{applicationId}")
    @Operation(summary = "Get card decision summary for an application")
    public ResponseEntity<CardDecisionResponse> getDecision(@PathVariable UUID applicationId) {
        return ResponseEntity.ok(decisionService.getDecisionByApplicationId(applicationId));
    }

    @PostMapping("/first-login/pin-change")
    @Operation(summary = "Complete first login and set a new 4-digit PIN")
    public ResponseEntity<FirstLoginPinChangeResponse> changePin(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody FirstLoginPinChangeRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        UUID userId = jwt != null ? UUID.fromString(jwt.getSubject()) : null;
        boolean isAdmin = jwt != null && jwt.getClaim("roles") instanceof Collection<?> roles
                && roles.stream().anyMatch(r -> "ADMIN".equalsIgnoreCase(r.toString()));
        return ResponseEntity.ok(activationService.changeFirstTimePin(request, correlationId, userId, isAdmin));
    }
}
