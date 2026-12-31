package com.novabank.application.service;

import com.novabank.application.dto.ApplicationStatusLookupRequest;
import com.novabank.application.dto.ApplicationStatusResponse;
import com.novabank.application.dto.AuditEntryResponse;
import com.novabank.application.dto.RevealRequest;
import com.novabank.application.dto.RevealedCredentialsResponse;
import com.novabank.application.dto.SubmitApplicationRequest;
import com.novabank.application.dto.SubmitApplicationResponse;
import com.novabank.application.feature.DocumentSubmissionEntity;
import com.novabank.shared.event.CardDecidedEvent;
import com.novabank.shared.event.CreditScoredEvent;

import java.util.List;
import java.util.UUID;

public interface ApplicationService {

    SubmitApplicationResponse submit(SubmitApplicationRequest request, String correlationId);

    SubmitApplicationResponse submit(SubmitApplicationRequest request, String correlationId, UUID userId);

    ApplicationStatusResponse lookupStatus(ApplicationStatusLookupRequest request);

    List<ApplicationStatusResponse> getMyApplications(UUID userId, String status, String cardTier, String search);

    ApplicationStatusResponse getDetailForUser(UUID applicationId, UUID userId, boolean isAdmin);

    ApplicationStatusResponse respondToOffer(UUID applicationId, UUID userId, boolean accepted, String correlationId);

    DocumentSubmissionEntity submitDocuments(UUID applicationId, UUID userId, String docType, String description, String fileName, String correlationId);

    RevealedCredentialsResponse revealCredentialsOnce(UUID applicationId, RevealRequest request, String correlationId);

    RevealedCredentialsResponse revealCredentialsOnce(UUID applicationId, RevealRequest request, String correlationId, UUID userId, boolean isAdmin);

    List<AuditEntryResponse> getAuditTrail(UUID applicationId);

    List<AuditEntryResponse> getAuditTrail(UUID applicationId, UUID userId, boolean isAdmin);

    List<AuditEntryResponse> getActivityForUser(UUID userId);

    List<ApplicationStatusResponse> listAllApplications(String status);

    List<DocumentSubmissionEntity> listAllDocumentSubmissions();

    DocumentSubmissionEntity reviewDocumentSubmission(UUID submissionId, boolean approved, String adminNote, UUID adminId, String correlationId);

    List<AuditEntryResponse> listAllAuditLogs();

    void handleCreditScored(UUID eventId, String correlationId, CreditScoredEvent event);

    void handleCardDecided(UUID eventId, String correlationId, CardDecidedEvent event);
}
