package com.novabank.card.provisioning;

import com.novabank.card.audit.CardAuditService;
import com.novabank.card.decision.CardDecisionEntity;
import com.novabank.card.dto.RevealCredentialsResponse;
import com.novabank.card.exception.CardDomainException;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import com.novabank.shared.security.MaskingUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Service
public class CardProvisioningService {

    private static final Logger log = LoggerFactory.getLogger(CardProvisioningService.class);
    private static final int MAX_GENERATION_ATTEMPTS = 10;

    private final CardRepository cardRepository;
    private final LuhnCardNumberGenerator cardNumberGenerator;
    private final PinGenerator pinGenerator;
    private final AesGcmEncryptor encryptor;
    private final HmacHasher hmacHasher;
    private final PasswordEncoder passwordEncoder;
    private final CardAuditService auditService;

    public CardProvisioningService(CardRepository cardRepository,
                                   LuhnCardNumberGenerator cardNumberGenerator,
                                   PinGenerator pinGenerator,
                                   AesGcmEncryptor encryptor,
                                   HmacHasher hmacHasher,
                                   PasswordEncoder passwordEncoder,
                                   CardAuditService auditService) {
        this.cardRepository = cardRepository;
        this.cardNumberGenerator = cardNumberGenerator;
        this.pinGenerator = pinGenerator;
        this.encryptor = encryptor;
        this.hmacHasher = hmacHasher;
        this.passwordEncoder = passwordEncoder;
        this.auditService = auditService;
    }

    @Transactional
    public CardEntity issueCard(CardDecisionEntity decision, String correlationId) {
        String cardNumber = generateUniqueCardNumber();
        String cardHash = hmacHasher.hashNormalized(cardNumber);
        String cardLast4 = MaskingUtils.last4(cardNumber);
        String firstTimePin = pinGenerator.generateFourDigitPin();

        LocalDate expiry = LocalDate.now().plusYears(4);
        Instant now = Instant.now();

        CardEntity card = new CardEntity(
                UUID.randomUUID(),
                decision.getApplicationId(),
                decision.getId(),
                decision.getIdentityDocHash(),
                encryptor.encrypt(cardNumber),
                cardHash,
                cardLast4,
                decision.getCardTier(),
                decision.getCreditLimitUsd(),
                passwordEncoder.encode(firstTimePin),
                encryptor.encrypt(firstTimePin),
                expiry.getMonthValue(),
                expiry.getYear(),
                now
        );
        card.setUserId(decision.getUserId());

        cardRepository.save(card);
        auditService.record(
                decision.getApplicationId(),
                card.getId(),
                "CARD_ISSUED",
                "SUCCESS",
                "Issued " + card.getCardTier() + " card ending " + cardLast4,
                correlationId
        );
        log.info("Issued {} card ending {} for applicationId={}",
                card.getCardTier(), cardLast4, decision.getApplicationId());
        return card;
    }

    @Transactional
    public RevealCredentialsResponse revealOnce(UUID applicationId, String identityDocHash, String correlationId) {
        CardEntity card = cardRepository.findByApplicationIdForUpdate(applicationId)
                .orElseThrow(() -> new CardDomainException(
                        HttpStatus.NOT_FOUND,
                        ErrorCode.CREDENTIALS_NOT_READY,
                        "Card credentials are not available for this application"
                ));

        if (!card.getIdentityDocHash().equals(identityDocHash)) {
            auditService.record(applicationId, card.getId(), "CREDENTIAL_REVEAL", "DENIED",
                    "Identity mismatch during reveal attempt", correlationId);
            throw new CardDomainException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.IDENTITY_VERIFICATION_FAILED,
                    "Identity verification failed"
            );
        }

        if (card.isCredentialsRevealed() || card.getFirstTimePinEncrypted() == null) {
            auditService.record(applicationId, card.getId(), "CREDENTIAL_REVEAL", "CONFLICT",
                    "Repeated credential reveal blocked", correlationId);
            throw new CardDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.CREDENTIALS_ALREADY_REVEALED,
                    "Card credentials have already been revealed and cannot be viewed again"
            );
        }

        String cardNumber = encryptor.decrypt(card.getCardNumberEncrypted());
        String firstTimePin = encryptor.decrypt(card.getFirstTimePinEncrypted());

        card.markCredentialsRevealed(Instant.now());
        cardRepository.save(card);

        auditService.record(applicationId, card.getId(), "CREDENTIAL_REVEAL", "SUCCESS",
                "One-time credential reveal completed for card ending " + card.getCardLast4(), correlationId);
        log.info("Completed one-time credential reveal for applicationId={} cardEnding={}",
                applicationId, card.getCardLast4());

        return new RevealCredentialsResponse(
                cardNumber,
                firstTimePin,
                card.getCardTier(),
                card.getCreditLimitUsd(),
                card.getExpiryMonth(),
                card.getExpiryYear()
        );
    }

    private String generateUniqueCardNumber() {
        for (int i = 0; i < MAX_GENERATION_ATTEMPTS; i++) {
            String candidate = cardNumberGenerator.generate();
            if (!cardRepository.existsByCardNumberHash(hmacHasher.hashNormalized(candidate))) {
                return candidate;
            }
        }
        throw new IllegalStateException("Unable to generate unique card number after retries");
    }
}
