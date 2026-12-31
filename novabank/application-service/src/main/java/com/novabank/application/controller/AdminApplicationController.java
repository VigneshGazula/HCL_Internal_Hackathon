package com.novabank.application.controller;

import com.novabank.application.dto.ApplicationStatusResponse;
import com.novabank.application.dto.AuditEntryResponse;
import com.novabank.application.feature.DocumentSubmissionEntity;
import com.novabank.application.service.ApplicationService;
import com.novabank.shared.correlation.CorrelationIdConstants;
import org.springframework.security.access.prepost.PreAuthorize;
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

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminApplicationController {

    private final ApplicationService applicationService;

    public AdminApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    public record ReviewDocumentsRequest(boolean approved, String adminNote) {}

    @GetMapping("/applications")
    public List<ApplicationStatusResponse> listApplications(@RequestParam(required = false) String status) {
        return applicationService.listAllApplications(status);
    }

    @GetMapping("/applications/documents")
    public List<DocumentSubmissionEntity> listDocuments() {
        return applicationService.listAllDocumentSubmissions();
    }

    @PostMapping("/applications/documents/{submissionId}/review")
    public DocumentSubmissionEntity reviewDocument(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID submissionId,
            @RequestBody ReviewDocumentsRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return applicationService.reviewDocumentSubmission(
                submissionId, request.approved(), request.adminNote(), UUID.fromString(jwt.getSubject()), correlationId);
    }

    @GetMapping("/audit-logs")
    public List<AuditEntryResponse> auditLogs() {
        return applicationService.listAllAuditLogs();
    }
}
