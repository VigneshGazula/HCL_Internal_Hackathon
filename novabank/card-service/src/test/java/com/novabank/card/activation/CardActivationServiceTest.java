package com.novabank.card.activation;

import com.novabank.card.audit.CardAuditService;
import com.novabank.card.dto.FirstLoginPinChangeRequest;
import com.novabank.card.dto.FirstLoginPinChangeResponse;
import com.novabank.card.exception.CardDomainException;
import com.novabank.card.provisioning.CardEntity;
import com.novabank.card.provisioning.CardRepository;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.security.HmacHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CardActivationServiceTest {

    @Mock
    private CardRepository cardRepository;
    @Mock
    private CardAuditService auditService;

    private HmacHasher hmacHasher;
    private PasswordEncoder passwordEncoder;
    private CardActivationService service;

    @BeforeEach
    void setUp() {
        String key = Base64.getEncoder().encodeToString("fedcba9876543210fedcba9876543210".getBytes());
        hmacHasher = new HmacHasher(key);
        passwordEncoder = new BCryptPasswordEncoder(4);
        service = new CardActivationService(
                cardRepository,
                hmacHasher,
                passwordEncoder,
                new PinPolicyValidator(),
                auditService,
                3
        );
    }

    private CardEntity sampleCard() {
        return new CardEntity(
                UUID.randomUUID(),
                UUID.randomUUID(),
                UUID.randomUUID(),
                hmacHasher.hashNormalized("ID123456"),
                "enc-card",
                hmacHasher.hashNormalized("4539123456789012"),
                "9012",
                "PLATINUM",
                BigDecimal.valueOf(40_000),
                passwordEncoder.encode("4829"),
                null,
                12,
                2030,
                Instant.now()
        );
    }

    @Test
    void changesPinAndMarksFirstLoginComplete() {
        CardEntity card = sampleCard();
        when(cardRepository.findByCardNumberHashForUpdate(card.getCardNumberHash()))
                .thenReturn(Optional.of(card));

        FirstLoginPinChangeResponse response = service.changeFirstTimePin(
                new FirstLoginPinChangeRequest("4539 1234 5678 9012", "4829", "ID123456", "7395", "7395"),
                "corr-1"
        );

        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.firstLoginComplete()).isTrue();
        assertThat(card.isFirstLoginComplete()).isTrue();
        assertThat(passwordEncoder.matches("7395", card.getPinHash())).isTrue();
    }

    @Test
    void locksCardAfterThreeFailedPinAttempts() {
        CardEntity card = sampleCard();
        when(cardRepository.findByCardNumberHashForUpdate(card.getCardNumberHash()))
                .thenReturn(Optional.of(card));

        FirstLoginPinChangeRequest badRequest = new FirstLoginPinChangeRequest(
                "4539123456789012", "0001", "ID123456", "7395", "7395"
        );

        assertThatThrownBy(() -> service.changeFirstTimePin(badRequest, "corr-1"))
                .isInstanceOf(CardDomainException.class)
                .hasMessageContaining("Attempts remaining: 2");
        assertThat(card.isLocked()).isFalse();

        assertThatThrownBy(() -> service.changeFirstTimePin(badRequest, "corr-2"))
                .isInstanceOf(CardDomainException.class)
                .hasMessageContaining("Attempts remaining: 1");
        assertThat(card.isLocked()).isFalse();

        assertThatThrownBy(() -> service.changeFirstTimePin(badRequest, "corr-3"))
                .isInstanceOf(CardDomainException.class)
                .extracting("errorCode").isEqualTo(ErrorCode.CARD_LOCKED);
        assertThat(card.isLocked()).isTrue();
        assertThat(card.getCardStatus()).isEqualTo("LOCKED");
    }
}
