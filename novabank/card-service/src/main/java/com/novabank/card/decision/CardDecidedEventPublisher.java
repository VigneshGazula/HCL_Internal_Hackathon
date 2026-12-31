package com.novabank.card.decision;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.event.CardDecidedEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class CardDecidedEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(CardDecidedEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public CardDecidedEventPublisher(KafkaTemplate<String, String> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String correlationId, CardDecidedEvent payload) {
        DomainEvent<CardDecidedEvent> envelope = DomainEvent.create(
                CardDecidedEvent.EVENT_TYPE,
                correlationId,
                payload
        );
        try {
            String json = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(KafkaTopics.CARD_DECIDED, payload.applicationId().toString(), json);
            log.info("Published CardDecided eventId={} applicationId={} status={} tier={}",
                    envelope.eventId(), payload.applicationId(), payload.decisionStatus(), payload.cardTier());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize CardDecided event", e);
        }
    }
}
