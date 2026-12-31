package com.novabank.card.decision;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.event.CardOfferRespondedEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class CardOfferRespondedConsumer {

    private static final Logger log = LoggerFactory.getLogger(CardOfferRespondedConsumer.class);

    private final CardDecisionService decisionService;
    private final ObjectMapper objectMapper;

    public CardOfferRespondedConsumer(CardDecisionService decisionService, ObjectMapper objectMapper) {
        this.decisionService = decisionService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = KafkaTopics.CARD_OFFER_RESPONDED, groupId = "card-service-offer-group")
    public void onMessage(String message) {
        try {
            DomainEvent<CardOfferRespondedEvent> event = objectMapper.readValue(
                    message,
                    new TypeReference<DomainEvent<CardOfferRespondedEvent>>() {}
            );
            String correlationId = event.correlationId();
            if (correlationId != null) {
                MDC.put(CorrelationIdConstants.MDC_KEY, correlationId);
            }
            decisionService.processOfferResponse(event.eventId(), correlationId, event.payload());
        } catch (Exception e) {
            log.error("Failed processing CardOfferResponded event: {}", e.getMessage());
            throw new IllegalStateException("Failed to process CardOfferResponded event", e);
        } finally {
            MDC.remove(CorrelationIdConstants.MDC_KEY);
        }
    }
}
