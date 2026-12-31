package com.novabank.auth.messaging;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.auth.repository.NotificationPreferenceRepository;
import com.novabank.auth.repository.UserRepository;
import com.novabank.auth.service.EmailService;
import com.novabank.shared.event.KafkaTopics;
import com.novabank.shared.event.NotificationRequestedEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class AuthNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(AuthNotificationListener.class);

    private final ObjectMapper objectMapper;
    private final UserRepository userRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final EmailService emailService;

    public AuthNotificationListener(
            ObjectMapper objectMapper,
            UserRepository userRepository,
            NotificationPreferenceRepository preferenceRepository,
            EmailService emailService
    ) {
        this.objectMapper = objectMapper;
        this.userRepository = userRepository;
        this.preferenceRepository = preferenceRepository;
        this.emailService = emailService;
    }

    @KafkaListener(topics = KafkaTopics.NOTIFICATION_REQUESTED, groupId = "auth-service-notifications")
    public void onNotificationRequested(String payload) {
        try {
            NotificationRequestedEvent event = objectMapper.readValue(payload, NotificationRequestedEvent.class);
            if (!event.sendEmail() || event.userId() == null) {
                return;
            }
            boolean emailAllowed = preferenceRepository.findById(event.userId())
                    .map(p -> p.isEmailEnabled())
                    .orElse(true);
            if (!emailAllowed) {
                return;
            }
            String email = event.recipientEmail();
            if (email == null || email.isBlank()) {
                email = userRepository.findById(event.userId()).map(u -> u.getEmail()).orElse(null);
            }
            if (email != null && !email.isBlank()) {
                emailService.sendGenericNotification(email, event.title(), event.message());
            }
        } catch (Exception ex) {
            log.warn("Failed to process notification email event: {}", ex.getMessage());
        }
    }
}
