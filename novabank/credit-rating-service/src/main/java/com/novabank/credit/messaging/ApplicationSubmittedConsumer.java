package com.novabank.credit.messaging;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.credit.service.CreditRatingService;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class ApplicationSubmittedConsumer {

    private static final Logger log = LoggerFactory.getLogger(ApplicationSubmittedConsumer.class);

    private final CreditRatingService creditRatingService;
    private final ObjectMapper objectMapper;

    public ApplicationSubmittedConsumer(CreditRatingService creditRatingService, ObjectMapper objectMapper) {
        this.creditRatingService = creditRatingService;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(topics = KafkaTopics.APPLICATION_SUBMITTED, groupId = "credit-rating-service-group")
    public void onMessage(String message) {
        try {
            DomainEvent<ApplicationSubmittedEvent> event = objectMapper.readValue(
                    message,
                    new TypeReference<DomainEvent<ApplicationSubmittedEvent>>() {}
            );
            String correlationId = event.correlationId();
            if (correlationId != null) {
                MDC.put(CorrelationIdConstants.MDC_KEY, correlationId);
            }
            log.info("Consumed ApplicationSubmitted eventId={} applicationId={}",
                    event.eventId(), event.payload().applicationId());
            creditRatingService.processApplicationSubmitted(event.eventId(), correlationId, event.payload());
        } catch (Exception e) {
            log.error("Failed processing ApplicationSubmitted event: {}", e.getMessage());
            throw new IllegalStateException("Failed to process ApplicationSubmitted event", e);
        } finally {
            MDC.remove(CorrelationIdConstants.MDC_KEY);
        }
    }
}
