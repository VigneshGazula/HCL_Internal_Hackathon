package com.novabank.card.decision;

import com.novabank.card.audit.CardAuditService;
import com.novabank.card.dto.CardDecisionResponse;
import com.novabank.card.exception.CardDomainException;
import com.novabank.card.provisioning.CardEntity;
import com.novabank.card.provisioning.CardProvisioningService;
import com.novabank.card.provisioning.CardRepository;
import com.novabank.shared.card.CardTierOrder;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.event.CardDecidedEvent;
import com.novabank.shared.event.CardOfferRespondedEvent;
import com.novabank.shared.event.CreditScoredEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class CardDecisionService {

    private static final Logger log = LoggerFactory.getLogger(CardDecisionService.class);
    private static final List<String> ACTIVE_CARD_STATUSES = List.of("ISSUED", "ACTIVE", "FROZEN");

    private final CardDecisionRepository decisionRepository;
    private final CardRepository cardRepository;
    private final ProcessedEventRepository processedEventRepository;
    private final CardDecisionEvaluator decisionEvaluator;
    private final CardProvisioningService provisioningService;
    private final CardDecidedEventPublisher eventPublisher;
    private final CardAuditService auditService;

    public CardDecisionService(CardDecisionRepository decisionRepository,
                               CardRepository cardRepository,
                               ProcessedEventRepository processedEventRepository,
                               CardDecisionEvaluator decisionEvaluator,
                               CardProvisioningService provisioningService,
                               CardDecidedEventPublisher eventPublisher,
                               CardAuditService auditService) {
        this.decisionRepository = decisionRepository;
        this.cardRepository = cardRepository;
        this.processedEventRepository = processedEventRepository;
        this.decisionEvaluator = decisionEvaluator;
        this.provisioningService = provisioningService;
        this.eventPublisher = eventPublisher;
        this.auditService = auditService;
    }

    @Transactional
    public void processCreditScored(UUID eventId, String correlationId, CreditScoredEvent event) {
        if (processedEventRepository.existsById(eventId)) {
            log.info("Skipping duplicate CreditScored eventId={} applicationId={}",
                    eventId, event.applicationId());
            return;
        }

        Instant now = Instant.now();
        Optional<String> highestEligibleOpt = CardTierOrder.highestEligibleForScore(event.score());
        String preferredTier = event.preferredCardTier() != null ? event.preferredCardTier().trim().toUpperCase() : null;

        CardDecisionResult result;
        String eligibleTier = highestEligibleOpt.orElse(null);
        String offeredTier = null;

        if (preferredTier == null) {
            result = decisionEvaluator.decide(event.score());
        } else if (highestEligibleOpt.isEmpty()) {
            result = new CardDecisionResult("DOCUMENTS_REQUIRED", null, null,
                    "Credit score " + event.score() + " requires additional documents for manual review.");
        } else {
            String highest = highestEligibleOpt.get();
            String targetTier = CardTierOrder.rank(preferredTier) <= CardTierOrder.rank(highest) ? preferredTier : highest;
            if (event.userId() != null && cardRepository.existsByUserIdAndCardTierAndCardStatusIn(event.userId(), targetTier, ACTIVE_CARD_STATUSES)) {
                result = new CardDecisionResult("REJECTED", null, null,
                        "You already hold an active NovaBank " + targetTier + " card (one active card per type per user).");
            } else if (CardTierOrder.rank(preferredTier) <= CardTierOrder.rank(highest)) {
                BigDecimal limit = CardTierOrder.defaultLimitForTier(preferredTier);
                result = new CardDecisionResult("APPROVED", preferredTier, limit,
                        "Approved for preferred NovaBank " + preferredTier + " card with credit limit $" + limit.toPlainString());
            } else {
                offeredTier = highest;
                BigDecimal offerLimit = CardTierOrder.defaultLimitForTier(highest);
                result = new CardDecisionResult("OFFER_PENDING", null, offerLimit,
                        "Score " + event.score() + " qualifies for NovaBank " + highest + " (preferred " + preferredTier + " requires a higher score). Please accept or decline the offer.");
            }
        }

        CardDecisionEntity decision = decisionRepository.save(new CardDecisionEntity(
                UUID.randomUUID(),
                event.applicationId(),
                event.identityDocHash(),
                event.score(),
                result.decisionStatus(),
                result.cardTier(),
                result.creditLimitUsd(),
                result.reason(),
                now,
                event.userId(),
                preferredTier,
                eligibleTier,
                offeredTier
        ));

        String cardLast4 = null;
        UUID cardId = null;
        if (result.isApproved()) {
            CardEntity card = provisioningService.issueCard(decision, correlationId);
            cardLast4 = card.getCardLast4();
            cardId = card.getId();
        }

        auditService.record(
                event.applicationId(),
                cardId,
                "CARD_DECISION",
                result.decisionStatus(),
                result.reason(),
                correlationId
        );

        processedEventRepository.save(new ProcessedEventEntity(
                eventId,
                CreditScoredEvent.EVENT_TYPE,
                now
        ));

        eventPublisher.publish(correlationId, new CardDecidedEvent(
                event.applicationId(),
                result.decisionStatus(),
                result.cardTier(),
                result.creditLimitUsd(),
                cardLast4,
                result.reason(),
                now,
                event.userId(),
                eligibleTier,
                offeredTier
        ));
    }

    @Transactional
    public void processOfferResponse(UUID eventId, String correlationId, CardOfferRespondedEvent event) {
        if (processedEventRepository.existsById(eventId)) {
            return;
        }
        Instant now = Instant.now();
        CardDecisionEntity decision = decisionRepository.findByApplicationId(event.applicationId())
                .orElseThrow(() -> new IllegalStateException("Decision not found for application " + event.applicationId()));

        if (!"OFFER_PENDING".equals(decision.getDecisionStatus())) {
            processedEventRepository.save(new ProcessedEventEntity(eventId, CardOfferRespondedEvent.EVENT_TYPE, now));
            return;
        }

        String cardLast4 = null;
        UUID cardId = null;
        if (event.accepted()) {
            String tier = decision.getOfferedCardTier();
            BigDecimal limit = CardTierOrder.defaultLimitForTier(tier);
            if (event.userId() != null && cardRepository.existsByUserIdAndCardTierAndCardStatusIn(event.userId(), tier, ACTIVE_CARD_STATUSES)) {
                decision.declineOffer("Cannot issue " + tier + ": you already hold an active " + tier + " card.");
            } else {
                decision.acceptOffer(tier, limit, "Applicant accepted counter-offer for NovaBank " + tier + " card.");
                decisionRepository.save(decision);
                CardEntity card = provisioningService.issueCard(decision, correlationId);
                cardLast4 = card.getCardLast4();
                cardId = card.getId();
            }
        } else {
            decision.declineOffer("Applicant declined the counter-offer for NovaBank " + decision.getOfferedCardTier() + ".");
        }

        decisionRepository.save(decision);
        auditService.record(
                event.applicationId(),
                cardId,
                "CARD_OFFER_RESPONDED",
                decision.getDecisionStatus(),
                decision.getReason(),
                correlationId
        );
        processedEventRepository.save(new ProcessedEventEntity(eventId, CardOfferRespondedEvent.EVENT_TYPE, now));

        eventPublisher.publish(correlationId, new CardDecidedEvent(
                event.applicationId(),
                decision.getDecisionStatus(),
                decision.getCardTier(),
                decision.getCreditLimitUsd(),
                cardLast4,
                decision.getReason(),
                now,
                decision.getUserId(),
                decision.getEligibleCardTier(),
                decision.getOfferedCardTier()
        ));
    }

    @Transactional(readOnly = true)
    public CardDecisionResponse getDecisionByApplicationId(UUID applicationId) {
        CardDecisionEntity decision = decisionRepository.findByApplicationId(applicationId)
                .orElseThrow(() -> new CardDomainException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.CARD_DECISION_NOT_FOUND,
                        "Card decision not found for application " + applicationId
                ));

        Optional<CardEntity> cardOpt = cardRepository.findByApplicationId(applicationId);

        return new CardDecisionResponse(
                decision.getApplicationId(),
                decision.getDecisionStatus(),
                decision.getCardTier(),
                decision.getCreditLimitUsd(),
                cardOpt.map(CardEntity::getCardLast4).orElse(null),
                cardOpt.map(CardEntity::isCredentialsRevealed).orElse(false),
                cardOpt.map(CardEntity::isFirstLoginComplete).orElse(false),
                cardOpt.map(CardEntity::isLocked).orElse(false),
                decision.getReason(),
                decision.getCreatedAt()
        );
    }
}
