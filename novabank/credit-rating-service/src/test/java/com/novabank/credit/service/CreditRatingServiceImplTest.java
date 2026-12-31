package com.novabank.credit.service;

import com.novabank.credit.domain.CreditAuditLogEntity;
import com.novabank.credit.domain.CreditScoreEntity;
import com.novabank.credit.domain.ProcessedEventEntity;
import com.novabank.credit.messaging.CreditScoredEventPublisher;
import com.novabank.credit.repository.CreditAuditLogRepository;
import com.novabank.credit.repository.CreditScoreRepository;
import com.novabank.credit.repository.ProcessedEventRepository;
import com.novabank.credit.rule.CreditScoreEvaluator;
import com.novabank.credit.rule.HighSalaryRule;
import com.novabank.credit.rule.LowSalaryRule;
import com.novabank.credit.rule.MediumSalaryRule;
import com.novabank.credit.rule.MultipleCardsRule;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.event.CreditScoredEvent;
import com.novabank.shared.security.HmacHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CreditRatingServiceImplTest {

    @Mock
    private CreditScoreRepository scoreRepository;
    @Mock
    private CreditAuditLogRepository auditLogRepository;
    @Mock
    private ProcessedEventRepository processedEventRepository;
    @Mock
    private CreditScoredEventPublisher eventPublisher;

    private CreditRatingServiceImpl service;

    @BeforeEach
    void setUp() {
        CreditScoreEvaluator evaluator = new CreditScoreEvaluator(List.of(
                new MultipleCardsRule(),
                new HighSalaryRule(),
                new MediumSalaryRule(),
                new LowSalaryRule()
        ));
        String key = Base64.getEncoder().encodeToString("fedcba9876543210fedcba9876543210".getBytes());
        service = new CreditRatingServiceImpl(
                scoreRepository,
                auditLogRepository,
                processedEventRepository,
                evaluator,
                eventPublisher,
                new HmacHasher(key)
        );
    }

    @Test
    void skipsDuplicateEventIdempotently() {
        UUID eventId = UUID.randomUUID();
        when(processedEventRepository.existsById(eventId)).thenReturn(true);

        ApplicationSubmittedEvent event = new ApplicationSubmittedEvent(
                UUID.randomUUID(), "hash123", BigDecimal.valueOf(250_000), 0, "FULL_TIME", Instant.now()
        );

        service.processApplicationSubmitted(eventId, "corr-1", event);

        verifyNoInteractions(scoreRepository, auditLogRepository, eventPublisher);
    }

    @Test
    void reusesExistingCreditScoreWhenPresent() {
        UUID eventId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        when(processedEventRepository.existsById(eventId)).thenReturn(false);
        when(scoreRepository.findByIdentityDocHash("hash-existing"))
                .thenReturn(Optional.of(new CreditScoreEntity(
                        UUID.randomUUID(), "hash-existing", 250, "PRE_EXISTING_SCORE",
                        UUID.randomUUID(), Instant.now(), Instant.now()
                )));

        ApplicationSubmittedEvent event = new ApplicationSubmittedEvent(
                appId, "hash-existing", BigDecimal.valueOf(300_000), 0, "FULL_TIME", Instant.now()
        );

        service.processApplicationSubmitted(eventId, "corr-2", event);

        verify(scoreRepository, never()).save(any(CreditScoreEntity.class));
        verify(auditLogRepository).save(any(CreditAuditLogEntity.class));
        verify(processedEventRepository).save(any(ProcessedEventEntity.class));

        ArgumentCaptor<CreditScoredEvent> captor = ArgumentCaptor.forClass(CreditScoredEvent.class);
        verify(eventPublisher).publish(eq("corr-2"), captor.capture());
        assertThat(captor.getValue().score()).isEqualTo(250);
        assertThat(captor.getValue().reusedExisting()).isTrue();
    }

    @Test
    void calculatesAndPersistsScoreWhenNoneExists() {
        UUID eventId = UUID.randomUUID();
        UUID appId = UUID.randomUUID();
        when(processedEventRepository.existsById(eventId)).thenReturn(false);
        when(scoreRepository.findByIdentityDocHash("hash-new")).thenReturn(Optional.empty());

        ApplicationSubmittedEvent event = new ApplicationSubmittedEvent(
                appId, "hash-new", BigDecimal.valueOf(250_000), 1, "FULL_TIME", Instant.now()
        );

        service.processApplicationSubmitted(eventId, "corr-3", event);

        verify(scoreRepository).save(any(CreditScoreEntity.class));
        verify(auditLogRepository).save(any(CreditAuditLogEntity.class));
        verify(processedEventRepository).save(any(ProcessedEventEntity.class));

        ArgumentCaptor<CreditScoredEvent> captor = ArgumentCaptor.forClass(CreditScoredEvent.class);
        verify(eventPublisher).publish(eq("corr-3"), captor.capture());
        assertThat(captor.getValue().score()).isEqualTo(500);
        assertThat(captor.getValue().ruleApplied()).isEqualTo("HIGH_SALARY");
        assertThat(captor.getValue().reusedExisting()).isFalse();
    }
}
