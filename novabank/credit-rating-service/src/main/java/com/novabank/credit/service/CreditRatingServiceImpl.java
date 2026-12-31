package com.novabank.credit.service;

import com.novabank.credit.client.CardServiceInternalClient;
import com.novabank.credit.domain.CreditAuditLogEntity;
import com.novabank.credit.domain.CreditScoreEntity;
import com.novabank.credit.domain.ProcessedEventEntity;
import com.novabank.credit.dto.CreditScoreResponse;
import com.novabank.credit.dto.SeedCreditScoreRequest;
import com.novabank.credit.exception.ResourceNotFoundException;
import com.novabank.credit.messaging.CreditScoredEventPublisher;
import com.novabank.credit.repository.CreditAuditLogRepository;
import com.novabank.credit.repository.CreditScoreRepository;
import com.novabank.credit.repository.ProcessedEventRepository;
import com.novabank.credit.rule.CreditScoreEvaluator;
import com.novabank.credit.rule.CreditScoreInput;
import com.novabank.credit.rule.CreditScoreResult;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.security.HmacHasher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class CreditRatingServiceImpl implements CreditRatingService {

    private static final Logger log = LoggerFactory.getLogger(CreditRatingServiceImpl.class);

    private final CreditScoreRepository scoreRepository;
    private final CreditAuditLogRepository auditLogRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final CreditScoreEvaluator scoreEvaluator;
    private final CreditScoredEventPublisher eventPublisher;
    private final HmacHasher hmacHasher;
    private final CardServiceInternalClient cardServiceInternalClient;

    public CreditRatingServiceImpl(CreditScoreRepository scoreRepository,
                                   CreditAuditLogRepository auditLogRepository,
                                   ProcessedEventRepository processedEventRepository,
                                   CreditScoreEvaluator scoreEvaluator,
                                   CreditScoredEventPublisher eventPublisher,
                                   HmacHasher hmacHasher) {
        this(scoreRepository, auditLogRepository, processedEventRepository, scoreEvaluator, eventPublisher, hmacHasher, null);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public CreditRatingServiceImpl(CreditScoreRepository scoreRepository,
                                   CreditAuditLogRepository auditLogRepository,
                                   ProcessedEventRepository processedEventRepository,
                                   CreditScoreEvaluator scoreEvaluator,
                                   CreditScoredEventPublisher eventPublisher,
                                   HmacHasher hmacHasher,
                                   CardServiceInternalClient cardServiceInternalClient) {
        this.scoreRepository = scoreRepository;
        this.auditLogRepository = auditLogRepository;
        this.processedEventRepository = processedEventRepository;
        this.scoreEvaluator = scoreEvaluator;
        this.eventPublisher = eventPublisher;
        this.hmacHasher = hmacHasher;
        this.cardServiceInternalClient = cardServiceInternalClient;
    }

    @Override
    @Transactional
    public void processApplicationSubmitted(UUID eventId, String correlationId, ApplicationSubmittedEvent event) {
        if (processedEventRepository.existsById(eventId)) {
            log.info("Skipping duplicate ApplicationSubmitted eventId={} applicationId={}",
                    eventId, event.applicationId());
            return;
        }

        Instant now = Instant.now();
        Optional<CreditScoreEntity> existing = scoreRepository.findByIdentityDocHash(event.identityDocHash());

        int score;
        String ruleApplied;
        boolean reusedExisting;

        if (existing.isPresent()) {
            CreditScoreEntity entity = existing.get();
            score = entity.getScore();
            ruleApplied = entity.getRuleApplied();
            reusedExisting = true;
            log.info("Reusing existing credit score={} for applicationId={}", score, event.applicationId());
        } else {
            int novabankCards = cardServiceInternalClient != null ? cardServiceInternalClient.getActiveCardCount(event.userId()) : 0;
            int totalExistingCards = event.existingCreditCards() + novabankCards;
            CreditScoreResult result = scoreEvaluator.evaluate(
                    new CreditScoreInput(event.annualSalaryUsd(), totalExistingCards)
            );
            score = result.score();
            ruleApplied = result.ruleApplied();
            reusedExisting = false;
            scoreRepository.save(new CreditScoreEntity(
                    UUID.randomUUID(),
                    event.identityDocHash(),
                    score,
                    ruleApplied,
                    event.applicationId(),
                    now,
                    now
            ));
            log.info("Calculated credit score={} rule={} totalCards={} (novabank={}) for applicationId={}",
                    score, ruleApplied, totalExistingCards, novabankCards, event.applicationId());
        }

        auditLogRepository.save(new CreditAuditLogEntity(
                UUID.randomUUID(),
                event.applicationId(),
                event.identityDocHash(),
                reusedExisting ? "SCORE_REUSED" : "SCORE_CALCULATED",
                score,
                ruleApplied,
                reusedExisting,
                correlationId,
                now
        ));

        processedEventRepository.save(new ProcessedEventEntity(
                eventId,
                ApplicationSubmittedEvent.EVENT_TYPE,
                now
        ));

        CreditScoredEvent scoredEvent = new CreditScoredEvent(
                event.applicationId(),
                event.identityDocHash(),
                score,
                ruleApplied,
                reusedExisting,
                now,
                event.userId(),
                event.preferredCardTier()
        );
        eventPublisher.publish(correlationId, scoredEvent);
    }

    @Override
    @Transactional(readOnly = true)
    public CreditScoreResponse getByApplicationId(UUID applicationId) {
        CreditAuditLogEntity audit = auditLogRepository
                .findFirstByApplicationIdOrderByCreatedAtDesc(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        ErrorCode.CREDIT_SCORE_NOT_FOUND,
                        "Credit score not found for application " + applicationId
                ));
        return new CreditScoreResponse(
                audit.getApplicationId(),
                audit.getScore(),
                audit.getRuleApplied(),
                audit.isReusedExisting(),
                audit.getCreatedAt()
        );
    }

    @Override
    @Transactional
    public CreditScoreResponse seedScore(SeedCreditScoreRequest request, String correlationId) {
        String hash = hmacHasher.hashNormalized(request.identityDocNumber());
        Instant now = Instant.now();
        UUID syntheticAppId = UUID.randomUUID();

        CreditScoreEntity entity = scoreRepository.findByIdentityDocHash(hash)
                .map(existing -> {
                    existing.updateScore(request.score(), "PRE_EXISTING_SCORE", syntheticAppId, now);
                    return existing;
                })
                .orElseGet(() -> new CreditScoreEntity(
                        UUID.randomUUID(),
                        hash,
                        request.score(),
                        "PRE_EXISTING_SCORE",
                        syntheticAppId,
                        now,
                        now
                ));

        scoreRepository.save(entity);
        auditLogRepository.save(new CreditAuditLogEntity(
                UUID.randomUUID(),
                entity.getSourceApplicationId(),
                hash,
                "SCORE_SEEDED",
                entity.getScore(),
                entity.getRuleApplied(),
                false,
                correlationId,
                now
        ));

        return new CreditScoreResponse(
                entity.getSourceApplicationId(),
                entity.getScore(),
                entity.getRuleApplied(),
                false,
                now
        );
    }
}
