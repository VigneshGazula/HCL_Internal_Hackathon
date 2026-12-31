package com.novabank.application.controller;

import com.novabank.application.dto.ApplicationStatusLookupRequest;
import com.novabank.application.dto.ApplicationStatusResponse;
import com.novabank.application.dto.AuditEntryResponse;
import com.novabank.application.dto.RevealRequest;
import com.novabank.application.dto.RevealedCredentialsResponse;
import com.novabank.application.dto.SubmitApplicationRequest;
import com.novabank.application.dto.SubmitApplicationResponse;
import com.novabank.application.feature.DocumentSubmissionEntity;
import com.novabank.application.service.ApplicationService;
import com.novabank.shared.correlation.CorrelationIdConstants;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Applications", description = "Credit card application submission, status lookup, offers, and one-time credential reveal")
public class ApplicationController {

    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    public record OfferResponseRequest(boolean accepted) {}

    public record SubmitDocumentsRequest(
            @NotBlank String docType,
            @NotBlank String description,
            String fileName
    ) {}

    @PostMapping("/applications")
    @Operation(summary = "Submit a new credit card application")
    public ResponseEntity<SubmitApplicationResponse> submit(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody SubmitApplicationRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        UUID userId = jwt != null ? UUID.fromString(jwt.getSubject()) : null;
        SubmitApplicationResponse response = applicationService.submit(request, correlationId, userId);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/applications/my")
    @Operation(summary = "List applications belonging to the authenticated user")
    public List<ApplicationStatusResponse> myApplications(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String cardTier,
            @RequestParam(required = false) String search
    ) {
        return applicationService.getMyApplications(UUID.fromString(jwt.getSubject()), status, cardTier, search);
    }

    @GetMapping("/applications/{applicationId}")
    @Operation(summary = "Get detail for a specific application owned by the user")
    public ApplicationStatusResponse getDetail(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID applicationId
    ) {
        return applicationService.getDetailForUser(applicationId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
    }

    @PostMapping("/applications/{applicationId}/offer")
    @Operation(summary = "Accept or decline a counter-offered card tier")
    public ApplicationStatusResponse respondToOffer(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID applicationId,
            @RequestBody OfferResponseRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return applicationService.respondToOffer(applicationId, UUID.fromString(jwt.getSubject()), request.accepted(), correlationId);
    }

    @PostMapping("/applications/{applicationId}/documents")
    @Operation(summary = "Submit requested documents for a DOCUMENTS_REQUIRED application")
    public ResponseEntity<DocumentSubmissionEntity> submitDocuments(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID applicationId,
            @Valid @RequestBody SubmitDocumentsRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(
                applicationService.submitDocuments(applicationId, UUID.fromString(jwt.getSubject()),
                        request.docType(), request.description(), request.fileName(), correlationId)
        );
    }

    @PostMapping("/applications/status")
    @Operation(summary = "Verify identity and check application status timeline")
    public ResponseEntity<ApplicationStatusResponse> lookupStatus(
            @Valid @RequestBody ApplicationStatusLookupRequest request
    ) {
        return ResponseEntity.ok(applicationService.lookupStatus(request));
    }

    @PostMapping("/applications/{applicationId}/reveal")
    @Operation(summary = "Reveal card number and first-time PIN once for an approved application")
    public ResponseEntity<RevealedCredentialsResponse> revealOnce(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID applicationId,
            @Valid @RequestBody RevealRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        UUID userId = jwt != null ? UUID.fromString(jwt.getSubject()) : null;
        return ResponseEntity.ok(applicationService.revealCredentialsOnce(applicationId, request, correlationId, userId, isAdmin(jwt)));
    }

    @GetMapping("/applications/{applicationId}/audit")
    @Operation(summary = "Retrieve masked audit trail for an application")
    public ResponseEntity<List<AuditEntryResponse>> getAudit(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID applicationId
    ) {
        UUID userId = jwt != null ? UUID.fromString(jwt.getSubject()) : null;
        return ResponseEntity.ok(applicationService.getAuditTrail(applicationId, userId, isAdmin(jwt)));
    }

    @GetMapping("/activity")
    @Operation(summary = "Retrieve chronological activity history for the authenticated user")
    public List<AuditEntryResponse> myActivity(@AuthenticationPrincipal Jwt jwt) {
        return applicationService.getActivityForUser(UUID.fromString(jwt.getSubject()));
    }

    private boolean isAdmin(Jwt jwt) {
        Object roles = jwt != null ? jwt.getClaim("roles") : null;
        return roles instanceof Collection<?> col && col.stream().anyMatch(r -> "ADMIN".equalsIgnoreCase(r.toString()));
    }
}
