package com.novabank.application.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.event.CardOfferRespondedEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class CardOfferRespondedEventPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public CardOfferRespondedEventPublisher(KafkaTemplate<String, String> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String correlationId, CardOfferRespondedEvent payload) {
        try {
            DomainEvent<CardOfferRespondedEvent> envelope = DomainEvent.create(
                    CardOfferRespondedEvent.EVENT_TYPE,
                    correlationId,
                    payload
            );
            String json = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(KafkaTopics.CARD_OFFER_RESPONDED, payload.applicationId().toString(), json);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to publish CardOfferRespondedEvent", ex);
        }
    }
}
