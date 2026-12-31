package com.novabank.credit.controller;

import com.novabank.credit.dto.CreditScoreResponse;
import com.novabank.credit.dto.SeedCreditScoreRequest;
import com.novabank.credit.service.CreditRatingService;
import com.novabank.shared.correlation.CorrelationIdConstants;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/credit-scores")
@Tag(name = "Credit Scores", description = "Credit score lookup and demo seeding APIs")
public class CreditScoreController {

    private final CreditRatingService creditRatingService;

    public CreditScoreController(CreditRatingService creditRatingService) {
        this.creditRatingService = creditRatingService;
    }

    @GetMapping("/by-application/{applicationId}")
    @Operation(summary = "Get credit score result for an application")
    public ResponseEntity<CreditScoreResponse> getByApplication(@PathVariable UUID applicationId) {
        return ResponseEntity.ok(creditRatingService.getByApplicationId(applicationId));
    }

    @PostMapping("/seed")
    @ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
    @Operation(summary = "Seed a pre-existing credit score (dev/demo only)")
    public ResponseEntity<CreditScoreResponse> seedScore(
            @Valid @RequestBody SeedCreditScoreRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        CreditScoreResponse response = creditRatingService.seedScore(request, correlationId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
