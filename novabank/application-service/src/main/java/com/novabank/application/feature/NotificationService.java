package com.novabank.application.feature;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.event.KafkaTopics;
import com.novabank.shared.event.NotificationRequestedEvent;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    public NotificationService(
            NotificationRepository repository,
            KafkaTemplate<String, String> kafkaTemplate,
            ObjectMapper objectMapper
    ) {
        this.repository = repository;
        this.kafkaTemplate = kafkaTemplate;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void createAndDispatch(UUID userId, String recipientEmail, String category, String title, String message, boolean sendEmail) {
        if (userId == null) {
            return;
        }
        Instant now = Instant.now();
        repository.save(new NotificationEntity(UUID.randomUUID(), userId, category, title, message, now));
        try {
            NotificationRequestedEvent event = new NotificationRequestedEvent(
                    UUID.randomUUID(), userId, recipientEmail, category, title, message, sendEmail, now
            );
            kafkaTemplate.send(KafkaTopics.NOTIFICATION_REQUESTED, userId.toString(), objectMapper.writeValueAsString(event));
        } catch (Exception ignored) {
            // In-app notification is already persisted
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationEntity> listForUser(UUID userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> unreadCount(UUID userId) {
        return Map.of("unreadCount", repository.countByUserIdAndReadFalse(userId));
    }

    @Transactional
    public void markRead(UUID userId, UUID notificationId) {
        repository.findById(notificationId).ifPresent(n -> {
            if (n.getUserId().equals(userId)) {
                n.markRead();
                repository.save(n);
            }
        });
    }

    @Transactional
    public void markAllRead(UUID userId) {
        List<NotificationEntity> list = repository.findByUserIdOrderByCreatedAtDesc(userId);
        list.forEach(NotificationEntity::markRead);
        repository.saveAll(list);
    }
}
