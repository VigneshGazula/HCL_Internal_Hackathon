package com.novabank.application.messaging;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.application.service.ApplicationService;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.event.CardDecidedEvent;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class ApplicationStatusEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(ApplicationStatusEventConsumer.class);

    private final ApplicationService applicationService;
    private final ObjectMapper objectMapper;

    public ApplicationStatusEventConsumer(ApplicationService applicationService, ObjectMapper objectMapper) {
        this.applicationService = applicationService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = KafkaTopics.CREDIT_SCORED, groupId = "application-service-updates-group")
    public void onCreditScored(String message) {
        try {
            DomainEvent<CreditScoredEvent> event = objectMapper.readValue(
                    message,
                    new TypeReference<DomainEvent<CreditScoredEvent>>() {}
            );
            putCorrelationId(event.correlationId());
            log.info("Consumed CreditScored eventId={} applicationId={}",
                    event.eventId(), event.payload().applicationId());
            applicationService.handleCreditScored(event.eventId(), event.correlationId(), event.payload());
        } catch (Exception e) {
            log.error("Failed processing CreditScored event: {}", e.getMessage());
            throw new IllegalStateException("Failed to process CreditScored event", e);
        } finally {
            MDC.remove(CorrelationIdConstants.MDC_KEY);
        }
    }

    @KafkaListener(topics = KafkaTopics.CARD_DECIDED, groupId = "application-service-updates-group")
    public void onCardDecided(String message) {
        try {
            DomainEvent<CardDecidedEvent> event = objectMapper.readValue(
                    message,
                    new TypeReference<DomainEvent<CardDecidedEvent>>() {}
            );
            putCorrelationId(event.correlationId());
            log.info("Consumed CardDecided eventId={} applicationId={} status={}",
                    event.eventId(), event.payload().applicationId(), event.payload().decisionStatus());
            applicationService.handleCardDecided(event.eventId(), event.correlationId(), event.payload());
        } catch (Exception e) {
            log.error("Failed processing CardDecided event: {}", e.getMessage());
            throw new IllegalStateException("Failed to process CardDecided event", e);
        } finally {
            MDC.remove(CorrelationIdConstants.MDC_KEY);
        }
    }

    private void putCorrelationId(String correlationId) {
        if (correlationId != null) {
            MDC.put(CorrelationIdConstants.MDC_KEY, correlationId);
        }
    }
}
