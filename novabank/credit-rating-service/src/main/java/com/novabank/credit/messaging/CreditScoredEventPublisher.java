package com.novabank.credit.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class CreditScoredEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(CreditScoredEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public CreditScoredEventPublisher(KafkaTemplate<String, String> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String correlationId, CreditScoredEvent payload) {
        DomainEvent<CreditScoredEvent> envelope = DomainEvent.create(
                CreditScoredEvent.EVENT_TYPE,
                correlationId,
                payload
        );
        try {
            String json = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(KafkaTopics.CREDIT_SCORED, payload.applicationId().toString(), json);
            log.info("Published CreditScored eventId={} applicationId={} score={}",
                    envelope.eventId(), payload.applicationId(), payload.score());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize CreditScored event", e);
        }
    }
}
