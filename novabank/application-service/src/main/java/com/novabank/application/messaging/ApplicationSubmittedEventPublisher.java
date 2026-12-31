package com.novabank.application.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.event.DomainEvent;
import com.novabank.shared.event.KafkaTopics;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class ApplicationSubmittedEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(ApplicationSubmittedEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public ApplicationSubmittedEventPublisher(KafkaTemplate<String, String> kafkaTemplate, ObjectMapper objectMapper) {
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    public void publish(String correlationId, ApplicationSubmittedEvent payload) {
        DomainEvent<ApplicationSubmittedEvent> envelope = DomainEvent.create(
                ApplicationSubmittedEvent.EVENT_TYPE,
                correlationId,
                payload
        );
        try {
            String json = objectMapper.writeValueAsString(envelope);
            kafkaTemplate.send(KafkaTopics.APPLICATION_SUBMITTED, payload.applicationId().toString(), json);
            log.info("Published ApplicationSubmitted eventId={} applicationId={}",
                    envelope.eventId(), payload.applicationId());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize ApplicationSubmitted event", e);
        }
    }
}
