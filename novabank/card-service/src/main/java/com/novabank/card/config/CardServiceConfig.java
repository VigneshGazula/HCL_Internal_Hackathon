package com.novabank.card.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import org.apache.kafka.common.TopicPartition;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.backoff.ExponentialBackOff;

@Configuration
public class CardServiceConfig {

    @Bean
    public AesGcmEncryptor aesGcmEncryptor(@Value("${app.security.encryption-key}") String encryptionKey) {
        return new AesGcmEncryptor(encryptionKey);
    }

    @Bean
    public HmacHasher hmacHasher(@Value("${app.security.hmac-key}") String hmacKey) {
        return new HmacHasher(hmacKey);
    }

    @Bean
    public PasswordEncoder passwordEncoder(@Value("${app.security.bcrypt-strength:10}") int strength) {
        return new BCryptPasswordEncoder(strength);
    }

    @Bean
    public DefaultErrorHandler kafkaErrorHandler(KafkaTemplate<String, String> kafkaTemplate) {
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(
                kafkaTemplate,
                (record, ex) -> new TopicPartition(record.topic() + ".dlt", record.partition())
        );
        ExponentialBackOff backOff = new ExponentialBackOff(1000L, 2.0);
        backOff.setMaxAttempts(3);
        return new DefaultErrorHandler(recoverer, backOff);
    }

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper().findAndRegisterModules();
    }
}
