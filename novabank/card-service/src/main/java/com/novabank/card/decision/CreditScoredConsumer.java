package com.novabank.card.decision;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class CreditScoredConsumer {

    private static final Logger log = LoggerFactory.getLogger(CreditScoredConsumer.class);

    private final CardDecisionService decisionService;
    private final ObjectMapper objectMapper;

    public CreditScoredConsumer(CardDecisionService decisionService, ObjectMapper objectMapper) {
        this.decisionService = decisionService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = KafkaTopics.CREDIT_SCORED, groupId = "card-service-decision-group")
    public void onMessage(String message) {
        try {
            DomainEvent<CreditScoredEvent> event = objectMapper.readValue(
                    message,
                    new TypeReference<DomainEvent<CreditScoredEvent>>() {}
            );
            String correlationId = event.correlationId();
            if (correlationId != null) {
                MDC.put(CorrelationIdConstants.MDC_KEY, correlationId);
            }
            log.info("Consumed CreditScored eventId={} applicationId={} score={}",
                    event.eventId(), event.payload().applicationId(), event.payload().score());
            decisionService.processCreditScored(event.eventId(), correlationId, event.payload());
        } catch (Exception e) {
            log.error("Failed processing CreditScored event: {}", e.getMessage());
            throw new IllegalStateException("Failed to process CreditScored event", e);
        } finally {
            MDC.remove(CorrelationIdConstants.MDC_KEY);
        }
    }
}
