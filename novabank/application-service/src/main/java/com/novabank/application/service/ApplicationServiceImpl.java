package com.novabank.application.service;

import com.novabank.application.client.CardServiceClient;
import com.novabank.application.domain.ApplicationAuditLogEntity;
import com.novabank.application.domain.ApplicationEntity;
import com.novabank.application.domain.ApplicationStatus;
import com.novabank.application.domain.ProcessedEventEntity;
import com.novabank.application.dto.ApplicationStatusLookupRequest;
import com.novabank.application.dto.ApplicationStatusResponse;
import com.novabank.application.dto.ApplicationStatusResponse.TimelineStep;
import com.novabank.application.dto.AuditEntryResponse;
import com.novabank.application.dto.RevealRequest;
import com.novabank.application.dto.RevealedCredentialsResponse;
import com.novabank.application.dto.SubmitApplicationRequest;
import com.novabank.application.dto.SubmitApplicationResponse;
import com.novabank.application.exception.ApplicationDomainException;
import com.novabank.application.feature.DocumentSubmissionEntity;
import com.novabank.application.feature.DocumentSubmissionRepository;
import com.novabank.application.feature.NotificationService;
import com.novabank.application.messaging.ApplicationSubmittedEventPublisher;
import com.novabank.application.messaging.CardOfferRespondedEventPublisher;
import com.novabank.application.repository.ApplicationAuditLogRepository;
import com.novabank.application.repository.ApplicationRepository;
import com.novabank.application.repository.ProcessedEventRepository;
import com.novabank.shared.card.CardTierOrder;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.event.CardDecidedEvent;
import com.novabank.shared.event.CardOfferRespondedEvent;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import com.novabank.shared.security.MaskingUtils;
import com.novabank.shared.validation.ValidationRules;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class ApplicationServiceImpl implements ApplicationService {

    private static final Logger log = LoggerFactory.getLogger(ApplicationServiceImpl.class);

    private static final Set<ApplicationStatus> ACTIVE_STATUSES = Set.of(
            ApplicationStatus.SUBMITTED,
            ApplicationStatus.CREDIT_CHECK_PENDING,
            ApplicationStatus.SCORED,
            ApplicationStatus.OFFER_PENDING
    );

    private final ApplicationRepository applicationRepository;
    private final ApplicationAuditLogRepository auditLogRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final ApplicationSubmittedEventPublisher eventPublisher;
    private final CardOfferRespondedEventPublisher offerEventPublisher;
    private final CardServiceClient cardServiceClient;
    private final NotificationService notificationService;
    private final DocumentSubmissionRepository documentSubmissionRepository;
    private final AesGcmEncryptor encryptor;
    private final HmacHasher hmacHasher;

    public ApplicationServiceImpl(ApplicationRepository applicationRepository,
                                  ApplicationAuditLogRepository auditLogRepository,
                                  ProcessedEventRepository processedEventRepository,
                                  ApplicationSubmittedEventPublisher eventPublisher,
                                  CardServiceClient cardServiceClient,
                                  AesGcmEncryptor encryptor,
                                  HmacHasher hmacHasher) {
        this(applicationRepository, auditLogRepository, processedEventRepository, eventPublisher,
                null, cardServiceClient, null, null, encryptor, hmacHasher);
    }

    @Autowired
    public ApplicationServiceImpl(ApplicationRepository applicationRepository,
                                  ApplicationAuditLogRepository auditLogRepository,
                                  ProcessedEventRepository processedEventRepository,
                                  ApplicationSubmittedEventPublisher eventPublisher,
                                  CardOfferRespondedEventPublisher offerEventPublisher,
                                  CardServiceClient cardServiceClient,
                                  NotificationService notificationService,
                                  DocumentSubmissionRepository documentSubmissionRepository,
                                  AesGcmEncryptor encryptor,
                                  HmacHasher hmacHasher) {
        this.applicationRepository = applicationRepository;
        this.auditLogRepository = auditLogRepository;
        this.processedEventRepository = processedEventRepository;
        this.eventPublisher = eventPublisher;
        this.offerEventPublisher = offerEventPublisher;
        this.cardServiceClient = cardServiceClient;
        this.notificationService = notificationService;
        this.documentSubmissionRepository = documentSubmissionRepository;
        this.encryptor = encryptor;
        this.hmacHasher = hmacHasher;
    }

    @Override
    @Transactional
    public SubmitApplicationResponse submit(SubmitApplicationRequest request, String correlationId) {
        return submit(request, correlationId, null);
    }

    @Override
    @Transactional
    public SubmitApplicationResponse submit(SubmitApplicationRequest request, String correlationId, UUID userId) {
        validateAge(request.dateOfBirth());
        if (!ValidationRules.isValidIdentityDocument(request.identityDocType().name(), request.identityDocNumber())) {
            throw new ApplicationDomainException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    ValidationRules.identityDocumentFormatHint(request.identityDocType().name())
            );
        }

        String preferredTier = request.preferredCardTier() != null && !request.preferredCardTier().isBlank()
                ? request.preferredCardTier().trim().toUpperCase(Locale.ROOT)
                : CardTierOrder.VISA;
        if (CardTierOrder.rank(preferredTier) == 0) {
            throw new ApplicationDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR,
                    "Preferred card tier must be VISA, GOLD, or PLATINUM");
        }

        String normalizedId = HmacHasher.normalize(request.identityDocNumber());
        String identityHash = hmacHasher.hashNormalized(normalizedId);

        if (applicationRepository.existsByIdentityDocHashAndStatusIn(identityHash, ACTIVE_STATUSES)) {
            throw new ApplicationDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.DUPLICATE_ACTIVE_APPLICATION,
                    "An active credit card application already exists for this identity document"
            );
        }

        UUID applicationId = UUID.randomUUID();
        Instant now = Instant.now();

        ApplicationEntity entity = new ApplicationEntity(
                applicationId,
                request.firstName().trim(),
                request.lastName().trim(),
                request.dateOfBirth(),
                request.email().trim().toLowerCase(Locale.ROOT),
                request.phone().trim(),
                request.addressLine1().trim(),
                request.addressLine2() == null ? null : request.addressLine2().trim(),
                request.city().trim(),
                request.state().trim(),
                request.postalCode().trim(),
                request.country().trim(),
                request.employerName().trim(),
                request.employmentType(),
                request.annualSalaryUsd(),
                request.existingCreditCards(),
                request.identityDocType(),
                encryptor.encrypt(normalizedId),
                identityHash,
                MaskingUtils.last4(normalizedId),
                now
        );
        entity.setUserId(userId);
        entity.setPreferredCardTier(preferredTier);

        try {
            applicationRepository.saveAndFlush(entity);
        } catch (DataIntegrityViolationException ex) {
            throw new ApplicationDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.DUPLICATE_ACTIVE_APPLICATION,
                    "An active credit card application already exists for this identity document"
            );
        }

        recordAudit(applicationId, "APPLICATION_SUBMITTED",
                "Submitted " + preferredTier + " application (" + request.identityDocType() + " ending " + entity.getIdentityDocLast4() + ")",
                correlationId, now);

        eventPublisher.publish(correlationId, new ApplicationSubmittedEvent(
                applicationId,
                identityHash,
                request.annualSalaryUsd(),
                request.existingCreditCards(),
                request.employmentType().name(),
                now,
                userId,
                preferredTier
        ));

        if (notificationService != null && userId != null) {
            notificationService.createAndDispatch(
                    userId, entity.getEmail(), "APPLICATION",
                    "Application Submitted",
                    "Your NovaBank " + preferredTier + " application (" + applicationId + ") has been submitted.",
                    true
            );
        }

        log.info("Submitted applicationId={} docType={} preferredTier={}", applicationId, request.identityDocType(), preferredTier);
        return new SubmitApplicationResponse(applicationId, entity.getStatus().name(), now);
    }

    @Override
    @Transactional(readOnly = true)
    public ApplicationStatusResponse lookupStatus(ApplicationStatusLookupRequest request) {
        ApplicationEntity app = verifyApplicantIdentity(request.applicationId(), request.identityDocNumber());
        return toStatusResponse(app);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApplicationStatusResponse> getMyApplications(UUID userId, String status, String cardTier, String search) {
        return applicationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .filter(app -> status == null || status.isBlank() || status.equalsIgnoreCase("ALL")
                        || app.getStatus().name().equalsIgnoreCase(status.trim()))
                .filter(app -> cardTier == null || cardTier.isBlank() || cardTier.equalsIgnoreCase("ALL")
                        || (app.getCardTier() != null && app.getCardTier().equalsIgnoreCase(cardTier.trim()))
                        || (app.getPreferredCardTier() != null && app.getPreferredCardTier().equalsIgnoreCase(cardTier.trim())))
                .filter(app -> search == null || search.isBlank()
                        || app.getId().toString().toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT))
                        || (app.getCardTier() != null && app.getCardTier().toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT))))
                .map(this::toStatusResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ApplicationStatusResponse getDetailForUser(UUID applicationId, UUID userId, boolean isAdmin) {
        ApplicationEntity app = requireOwnedApplication(applicationId, userId, isAdmin);
        return toStatusResponse(app);
    }

    @Override
    @Transactional
    public ApplicationStatusResponse respondToOffer(UUID applicationId, UUID userId, boolean accepted, String correlationId) {
        ApplicationEntity app = requireOwnedApplication(applicationId, userId, false);
        if (app.getStatus() != ApplicationStatus.OFFER_PENDING) {
            throw new ApplicationDomainException(HttpStatus.CONFLICT, ErrorCode.OFFER_NOT_PENDING,
                    "This application does not have a pending card offer");
        }
        Instant now = Instant.now();
        if (offerEventPublisher != null) {
            offerEventPublisher.publish(correlationId, new CardOfferRespondedEvent(
                    applicationId, userId, accepted, app.getOfferedCardTier(), now
            ));
        }
        recordAudit(applicationId, accepted ? "OFFER_ACCEPTED" : "OFFER_DECLINED",
                (accepted ? "Accepted" : "Declined") + " counter-offer for " + app.getOfferedCardTier(),
                correlationId, now);
        if (!accepted) {
            app.applyCardDecision(ApplicationStatus.DECLINED_BY_USER, null, null, null,
                    "Applicant declined counter-offer for " + app.getOfferedCardTier(), now);
            applicationRepository.save(app);
        }
        return toStatusResponse(app);
    }

    @Override
    @Transactional
    public DocumentSubmissionEntity submitDocuments(UUID applicationId, UUID userId, String docType, String description, String fileName, String correlationId) {
        ApplicationEntity app = requireOwnedApplication(applicationId, userId, false);
        if (app.getStatus() != ApplicationStatus.DOCUMENTS_REQUIRED) {
            throw new ApplicationDomainException(HttpStatus.CONFLICT, ErrorCode.CONFLICT,
                    "Additional documents are only requested for applications with DOCUMENTS_REQUIRED status");
        }
        Instant now = Instant.now();
        DocumentSubmissionEntity submission = documentSubmissionRepository.save(new DocumentSubmissionEntity(
                UUID.randomUUID(), applicationId, userId, docType.trim(), description.trim(), fileName, now
        ));
        recordAudit(applicationId, "DOCUMENTS_SUBMITTED", "Submitted " + docType + " for review", correlationId, now);
        return submission;
    }

    @Override
    @Transactional
    public RevealedCredentialsResponse revealCredentialsOnce(UUID applicationId, RevealRequest request, String correlationId) {
        return revealCredentialsOnce(applicationId, request, correlationId, null, false);
    }

    @Override
    @Transactional
    public RevealedCredentialsResponse revealCredentialsOnce(UUID applicationId, RevealRequest request, String correlationId, UUID userId, boolean isAdmin) {
        ApplicationEntity app = requireOwnedApplication(applicationId, userId, isAdmin);
        if (!hmacHasher.matchesNormalized(request.identityDocNumber(), app.getIdentityDocHash())) {
            throw new ApplicationDomainException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.IDENTITY_VERIFICATION_FAILED,
                    "Application ID and identity document number do not match"
            );
        }

        if (app.getStatus() != ApplicationStatus.APPROVED) {
            throw new ApplicationDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CREDENTIALS_NOT_READY,
                    "Card credentials are only available for approved applications"
            );
        }

        if (app.isCredentialsRevealed()) {
            throw new ApplicationDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CREDENTIALS_ALREADY_REVEALED,
                    "Card credentials have already been revealed and cannot be viewed again"
            );
        }

        RevealedCredentialsResponse revealed = cardServiceClient.revealOnce(
                applicationId,
                app.getIdentityDocHash(),
                correlationId
        );

        Instant now = Instant.now();
        app.markCredentialsRevealed(now);
        applicationRepository.save(app);

        recordAudit(applicationId, "CREDENTIALS_REVEALED",
                "Applicant revealed card credentials once for card ending " + app.getCardLast4(),
                correlationId, now);
        return revealed;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditEntryResponse> getAuditTrail(UUID applicationId) {
        return getAuditTrail(applicationId, null, true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditEntryResponse> getAuditTrail(UUID applicationId, UUID userId, boolean isAdmin) {
        requireOwnedApplication(applicationId, userId, isAdmin);
        return auditLogRepository.findByApplicationIdOrderByCreatedAtAsc(applicationId).stream()
                .map(entry -> new AuditEntryResponse(
                        entry.getId(),
                        entry.getAction(),
                        entry.getDetails(),
                        entry.getCreatedAt()
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditEntryResponse> getActivityForUser(UUID userId) {
        List<UUID> appIds = applicationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(ApplicationEntity::getId)
                .toList();
        if (appIds.isEmpty()) {
            return List.of();
        }
        return appIds.stream()
                .flatMap(id -> auditLogRepository.findByApplicationIdOrderByCreatedAtAsc(id).stream())
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(entry -> new AuditEntryResponse(entry.getId(), entry.getAction(), entry.getDetails(), entry.getCreatedAt()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ApplicationStatusResponse> listAllApplications(String status) {
        return applicationRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(app -> status == null || status.isBlank() || status.equalsIgnoreCase("ALL")
                        || app.getStatus().name().equalsIgnoreCase(status.trim()))
                .map(this::toStatusResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<DocumentSubmissionEntity> listAllDocumentSubmissions() {
        return documentSubmissionRepository.findAllByOrderByCreatedAtDesc();
    }

    @Override
    @Transactional
    public DocumentSubmissionEntity reviewDocumentSubmission(UUID submissionId, boolean approved, String adminNote, UUID adminId, String correlationId) {
        DocumentSubmissionEntity submission = documentSubmissionRepository.findById(submissionId)
                .orElseThrow(() -> new ApplicationDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Document submission not found"));
        Instant now = Instant.now();
        submission.review(approved, adminNote, now);
        documentSubmissionRepository.save(submission);

        ApplicationEntity app = applicationRepository.findById(submission.getApplicationId())
                .orElseThrow(() -> new ApplicationDomainException(HttpStatus.NOT_FOUND, ErrorCode.APPLICATION_NOT_FOUND, "Application not found"));
        ApplicationStatus nextStatus = approved ? ApplicationStatus.SCORED : ApplicationStatus.REJECTED;
        app.applyDocumentReview(nextStatus, adminNote, adminId, now);
        applicationRepository.save(app);

        recordAudit(app.getId(), "DOCUMENTS_REVIEWED",
                "Admin " + (approved ? "approved" : "rejected") + " documents: " + adminNote, correlationId, now);
        if (notificationService != null) {
            notificationService.createAndDispatch(app.getUserId(), app.getEmail(), "APPLICATION",
                    "Document Review Completed",
                    "Your document review for application " + app.getId() + " was " + (approved ? "approved" : "rejected") + ".",
                    true);
        }
        return submission;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditEntryResponse> listAllAuditLogs() {
        return auditLogRepository.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .map(e -> new AuditEntryResponse(e.getId(), e.getAction(), e.getDetails(), e.getCreatedAt()))
                .toList();
    }

    @Override
    @Transactional
    public void handleCreditScored(UUID eventId, String correlationId, CreditScoredEvent event) {
        if (processedEventRepository.existsById(eventId)) {
            log.info("Skipping duplicate CreditScored eventId={} applicationId={}", eventId, event.applicationId());
            return;
        }

        Instant now = Instant.now();
        ApplicationEntity app = applicationRepository.findById(event.applicationId())
                .orElseThrow(() -> new IllegalStateException("Application not found: " + event.applicationId()));

        app.applyCreditScore(event.score(), event.ruleApplied(), now);
        applicationRepository.save(app);

        recordAudit(app.getId(), "CREDIT_SCORED",
                "Score=" + event.score() + " rule=" + event.ruleApplied() + " reused=" + event.reusedExisting(),
                correlationId, now);

        processedEventRepository.save(new ProcessedEventEntity(eventId, CreditScoredEvent.EVENT_TYPE, now));
    }

    @Override
    @Transactional
    public void handleCardDecided(UUID eventId, String correlationId, CardDecidedEvent event) {
        if (processedEventRepository.existsById(eventId)) {
            log.info("Skipping duplicate CardDecided eventId={} applicationId={}", eventId, event.applicationId());
            return;
        }

        Instant now = Instant.now();
        ApplicationEntity app = applicationRepository.findById(event.applicationId())
                .orElseThrow(() -> new IllegalStateException("Application not found: " + event.applicationId()));

        ApplicationStatus nextStatus = ApplicationStatus.valueOf(event.decisionStatus());
        app.applyOfferMetadata(event.eligibleCardTier(), event.offeredCardTier());
        app.applyCardDecision(
                nextStatus,
                event.cardTier(),
                event.creditLimitUsd(),
                event.cardLast4(),
                event.reason(),
                now
        );
        applicationRepository.save(app);

        recordAudit(app.getId(), "CARD_DECIDED",
                "Decision=" + event.decisionStatus()
                        + (event.cardTier() != null ? " tier=" + event.cardTier() : "")
                        + (event.offeredCardTier() != null ? " offered=" + event.offeredCardTier() : "")
                        + (event.creditLimitUsd() != null ? " limit=" + event.creditLimitUsd() : ""),
                correlationId, now);

        if (notificationService != null && app.getUserId() != null) {
            notificationService.createAndDispatch(
                    app.getUserId(), app.getEmail(), "CARD_DECISION",
                    "Application Decision: " + nextStatus.name(),
                    event.reason(),
                    true
            );
        }

        processedEventRepository.save(new ProcessedEventEntity(eventId, CardDecidedEvent.EVENT_TYPE, now));
    }

    private ApplicationEntity requireOwnedApplication(UUID applicationId, UUID userId, boolean isAdmin) {
        ApplicationEntity app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApplicationDomainException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.APPLICATION_NOT_FOUND,
                        "Application not found"
                ));
        if (!isAdmin && userId != null && app.getUserId() != null && !app.getUserId().equals(userId)) {
            throw new ApplicationDomainException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "You do not have permission to access this application"
            );
        }
        return app;
    }

    private ApplicationEntity verifyApplicantIdentity(UUID applicationId, String rawIdentityDoc) {
        ApplicationEntity app = applicationRepository.findById(applicationId)
                .orElseThrow(() -> new ApplicationDomainException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.APPLICATION_NOT_FOUND,
                        "Application not found"
                ));

        if (!hmacHasher.matchesNormalized(rawIdentityDoc, app.getIdentityDocHash())) {
            throw new ApplicationDomainException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.IDENTITY_VERIFICATION_FAILED,
                    "Application ID and identity document number do not match"
            );
        }
        return app;
    }

    private void validateAge(LocalDate dob) {
        int age = Period.between(dob, LocalDate.now()).getYears();
        if (age < 18) {
            throw new ApplicationDomainException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.VALIDATION_ERROR,
                    "Applicant must be at least 18 years old"
            );
        }
    }

    private void recordAudit(UUID applicationId, String action, String details, String correlationId, Instant now) {
        auditLogRepository.save(new ApplicationAuditLogEntity(
                UUID.randomUUID(), applicationId, action, details, correlationId, now
        ));
    }

    private ApplicationStatusResponse toStatusResponse(ApplicationEntity app) {
        boolean credentialsAvailable = app.getStatus() == ApplicationStatus.APPROVED && !app.isCredentialsRevealed();
        String maskedCard = app.getCardLast4() == null ? null : MaskingUtils.maskCardFromLast4(app.getCardLast4());
        return new ApplicationStatusResponse(
                app.getId(),
                app.getFirstName() + " " + app.getLastName(),
                "••••" + app.getIdentityDocLast4(),
                app.getStatus().name(),
                app.getCreditScore(),
                app.getScoreRuleApplied(),
                app.getCardTier(),
                app.getPreferredCardTier(),
                app.getEligibleCardTier(),
                app.getOfferedCardTier(),
                app.getCreditLimitUsd(),
                maskedCard,
                app.getDecisionReason(),
                credentialsAvailable,
                app.isCredentialsRevealed(),
                buildTimeline(app.getStatus()),
                app.getCreatedAt(),
                app.getUpdatedAt()
        );
    }

    private List<TimelineStep> buildTimeline(ApplicationStatus status) {
        String creditState = switch (status) {
            case SUBMITTED, CREDIT_CHECK_PENDING -> "CURRENT";
            case SCORED, OFFER_PENDING, APPROVED, DOCUMENTS_REQUIRED, DECLINED_BY_USER, REJECTED -> "COMPLETED";
        };
        String decisionState = switch (status) {
            case SUBMITTED, CREDIT_CHECK_PENDING -> "PENDING";
            case SCORED, OFFER_PENDING -> "CURRENT";
            case APPROVED, DOCUMENTS_REQUIRED, DECLINED_BY_USER, REJECTED -> "COMPLETED";
        };
        String outcomeLabel = switch (status) {
            case DOCUMENTS_REQUIRED -> "Documents Required";
            case OFFER_PENDING -> "Offer Pending";
            case DECLINED_BY_USER -> "Offer Declined";
            case REJECTED -> "Rejected";
            default -> "Card Decision";
        };
        String outcomeState = (status == ApplicationStatus.APPROVED || status == ApplicationStatus.DOCUMENTS_REQUIRED
                || status == ApplicationStatus.DECLINED_BY_USER || status == ApplicationStatus.REJECTED)
                ? "COMPLETED"
                : (status == ApplicationStatus.OFFER_PENDING ? "CURRENT" : "PENDING");

        return List.of(
                new TimelineStep("SUBMITTED", "Application Submitted", "COMPLETED"),
                new TimelineStep("CREDIT_CHECK", "Credit Check", creditState),
                new TimelineStep("SCORED", "Score Assigned", decisionState),
                new TimelineStep("DECISION", outcomeLabel, outcomeState)
        );
    }
}
