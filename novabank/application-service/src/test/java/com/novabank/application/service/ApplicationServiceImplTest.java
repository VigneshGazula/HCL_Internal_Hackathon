package com.novabank.application.service;

import com.novabank.application.client.CardServiceClient;
import com.novabank.application.domain.ApplicationEntity;
import com.novabank.application.domain.EmploymentType;
import com.novabank.application.domain.IdentityDocType;
import com.novabank.application.dto.SubmitApplicationRequest;
import com.novabank.application.dto.SubmitApplicationResponse;
import com.novabank.application.exception.ApplicationDomainException;
import com.novabank.application.messaging.ApplicationSubmittedEventPublisher;
import com.novabank.application.repository.ApplicationAuditLogRepository;
import com.novabank.application.repository.ApplicationRepository;
import com.novabank.application.repository.ProcessedEventRepository;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.event.ApplicationSubmittedEvent;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceImplTest {

    @Mock
    private ApplicationRepository applicationRepository;
    @Mock
    private ApplicationAuditLogRepository auditLogRepository;
    @Mock
    private ProcessedEventRepository processedEventRepository;
    @Mock
    private ApplicationSubmittedEventPublisher eventPublisher;
    @Mock
    private CardServiceClient cardServiceClient;

    private ApplicationServiceImpl service;

    @BeforeEach
    void setUp() {
        String encKey = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes());
        String hmacKey = Base64.getEncoder().encodeToString("fedcba9876543210fedcba9876543210".getBytes());
        service = new ApplicationServiceImpl(
                applicationRepository,
                auditLogRepository,
                processedEventRepository,
                eventPublisher,
                cardServiceClient,
                new AesGcmEncryptor(encKey),
                new HmacHasher(hmacKey)
        );
    }

    private SubmitApplicationRequest validRequest(LocalDate dob) {
        return new SubmitApplicationRequest(
                "Alex", "Morgan", dob, "alex@novabank.test", "+1 555 201 8899",
                "100 Harbor Way", "Apt 12B", "New York", "NY", "10001", "USA",
                "FinTech Corp", EmploymentType.FULL_TIME, BigDecimal.valueOf(240_000),
                1, IdentityDocType.PASSPORT, "P98765432"
        );
    }

    @Test
    void submitsValidApplicationAndPublishesEventWithoutRawPii() {
        when(applicationRepository.existsByIdentityDocHashAndStatusIn(any(), anyCollection()))
                .thenReturn(false);

        SubmitApplicationResponse response = service.submit(validRequest(LocalDate.of(1992, 5, 10)), "corr-1");

        assertThat(response.applicationId()).isNotNull();
        assertThat(response.status()).isEqualTo("CREDIT_CHECK_PENDING");
        verify(applicationRepository).saveAndFlush(any(ApplicationEntity.class));
        verify(auditLogRepository).save(any());

        ArgumentCaptor<ApplicationSubmittedEvent> captor = ArgumentCaptor.forClass(ApplicationSubmittedEvent.class);
        verify(eventPublisher).publish(eq("corr-1"), captor.capture());
        assertThat(captor.getValue().identityDocHash()).hasSize(64).doesNotContain("P98765432");
    }

    @Test
    void blocksDuplicateActiveApplicationForSameIdentityDocument() {
        when(applicationRepository.existsByIdentityDocHashAndStatusIn(any(), anyCollection()))
                .thenReturn(true);

        assertThatThrownBy(() -> service.submit(validRequest(LocalDate.of(1992, 5, 10)), "corr-2"))
                .isInstanceOf(ApplicationDomainException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.DUPLICATE_ACTIVE_APPLICATION);

        verifyNoInteractions(eventPublisher);
    }

    @Test
    void rejectsApplicantUnder18() {
        LocalDate underageDob = LocalDate.now().minusYears(17);

        assertThatThrownBy(() -> service.submit(validRequest(underageDob), "corr-3"))
                .isInstanceOf(ApplicationDomainException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.VALIDATION_ERROR);

        verifyNoInteractions(applicationRepository, eventPublisher);
    }
}
