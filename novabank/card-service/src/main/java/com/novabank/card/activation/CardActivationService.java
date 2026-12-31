package com.novabank.card.activation;

import com.novabank.card.audit.CardAuditService;
import com.novabank.card.banking.CardBankingService;
import com.novabank.card.dto.FirstLoginPinChangeRequest;
import com.novabank.card.dto.FirstLoginPinChangeResponse;
import com.novabank.card.exception.CardDomainException;
import com.novabank.card.provisioning.CardEntity;
import com.novabank.card.provisioning.CardRepository;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.security.HmacHasher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
public class CardActivationService {

    private static final Logger log = LoggerFactory.getLogger(CardActivationService.class);

    private final CardRepository cardRepository;
    private final HmacHasher hmacHasher;
    private final PasswordEncoder passwordEncoder;
    private final PinPolicyValidator pinPolicyValidator;
    private final CardAuditService auditService;
    private final CardBankingService bankingService;
    private final int maxFailedAttempts;

    public CardActivationService(CardRepository cardRepository,
                                 HmacHasher hmacHasher,
                                 PasswordEncoder passwordEncoder,
                                 PinPolicyValidator pinPolicyValidator,
                                 CardAuditService auditService,
                                 @Value("${app.pin.max-failed-attempts:3}") int maxFailedAttempts) {
        this(cardRepository, hmacHasher, passwordEncoder, pinPolicyValidator, auditService, null, maxFailedAttempts);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public CardActivationService(CardRepository cardRepository,
                                 HmacHasher hmacHasher,
                                 PasswordEncoder passwordEncoder,
                                 PinPolicyValidator pinPolicyValidator,
                                 CardAuditService auditService,
                                 CardBankingService bankingService,
                                 @Value("${app.pin.max-failed-attempts:3}") int maxFailedAttempts) {
        this.cardRepository = cardRepository;
        this.hmacHasher = hmacHasher;
        this.passwordEncoder = passwordEncoder;
        this.pinPolicyValidator = pinPolicyValidator;
        this.auditService = auditService;
        this.bankingService = bankingService;
        this.maxFailedAttempts = maxFailedAttempts;
    }

    @Transactional(noRollbackFor = CardDomainException.class)
    public FirstLoginPinChangeResponse changeFirstTimePin(FirstLoginPinChangeRequest request, String correlationId) {
        return changeFirstTimePin(request, correlationId, null, false);
    }

    @Transactional(noRollbackFor = CardDomainException.class)
    public FirstLoginPinChangeResponse changeFirstTimePin(FirstLoginPinChangeRequest request, String correlationId,
                                                          UUID authenticatedUserId, boolean isAdmin) {
        String cardHash = hmacHasher.hashNormalized(request.cardNumber());
        String identityHash = hmacHasher.hashNormalized(request.identityDocNumber());

        CardEntity card = cardRepository.findByCardNumberHashForUpdate(cardHash)
                .orElseThrow(() -> new CardDomainException(
                        HttpStatus.UNAUTHORIZED,
                        ErrorCode.INVALID_CREDENTIALS,
                        "Invalid card credentials"
                ));

        if (!isAdmin && authenticatedUserId != null && card.getUserId() != null && !card.getUserId().equals(authenticatedUserId)) {
            throw new CardDomainException(
                    HttpStatus.FORBIDDEN,
                    ErrorCode.FORBIDDEN,
                    "You do not have permission to activate this card"
            );
        }

        if (card.isLocked()) {
            auditService.record(card.getApplicationId(), card.getId(), "PIN_CHANGE", "LOCKED",
                    "Attempt on locked card ending " + card.getCardLast4(), correlationId);
            throw new CardDomainException(
                    HttpStatus.LOCKED,
                    ErrorCode.CARD_LOCKED,
                    "Card is locked due to too many failed PIN attempts. Please contact NovaBank support."
            );
        }

        if (card.isFirstLoginComplete()) {
            throw new CardDomainException(
                    HttpStatus.CONFLICT,
                    ErrorCode.FIRST_LOGIN_ALREADY_COMPLETED,
                    "First login and PIN change have already been completed for this card"
            );
        }

        boolean identityMatches = card.getIdentityDocHash().equals(identityHash);
        boolean pinMatches = passwordEncoder.matches(request.firstTimePin(), card.getPinHash());

        if (!identityMatches || !pinMatches) {
            Instant now = Instant.now();
            card.recordFailedAttempt(maxFailedAttempts, now);
            cardRepository.save(card);

            if (card.isLocked()) {
                auditService.record(card.getApplicationId(), card.getId(), "PIN_CHANGE", "LOCKED",
                        "Card locked after " + card.getFailedPinAttempts() + " failed attempts", correlationId);
                log.warn("Card locked for applicationId={} cardEnding={}",
                        card.getApplicationId(), card.getCardLast4());
                throw new CardDomainException(
                        HttpStatus.LOCKED,
                        ErrorCode.CARD_LOCKED,
                        "Card has been locked after 3 failed attempts. Please contact NovaBank support."
                );
            }

            int remaining = maxFailedAttempts - card.getFailedPinAttempts();
            auditService.record(card.getApplicationId(), card.getId(), "PIN_CHANGE", "FAILED",
                    "Invalid credentials; remaining attempts=" + remaining, correlationId);
            throw new CardDomainException(
                    HttpStatus.UNAUTHORIZED,
                    ErrorCode.INVALID_CREDENTIALS,
                    "Invalid card details or first-time PIN. Attempts remaining: " + remaining
            );
        }

        Optional<String> policyError = pinPolicyValidator.validate(
                request.firstTimePin(),
                request.newPin(),
                request.confirmPin()
        );
        if (policyError.isPresent()) {
            auditService.record(card.getApplicationId(), card.getId(), "PIN_CHANGE", "POLICY_REJECTED",
                    policyError.get(), correlationId);
            throw new CardDomainException(
                    HttpStatus.BAD_REQUEST,
                    ErrorCode.INVALID_PIN_POLICY,
                    policyError.get()
            );
        }

        Instant now = Instant.now();
        card.completeFirstLogin(passwordEncoder.encode(request.newPin()), now);
        cardRepository.save(card);
        if (bankingService != null) {
            bankingService.seedDemoTransactionsIfEmpty(card);
        }

        auditService.record(card.getApplicationId(), card.getId(), "PIN_CHANGE", "SUCCESS",
                "First login complete and PIN changed for card ending " + card.getCardLast4(), correlationId);
        log.info("First login complete for applicationId={} cardEnding={}",
                card.getApplicationId(), card.getCardLast4());

        return new FirstLoginPinChangeResponse(
                card.getCardStatus(),
                card.getCardLast4(),
                card.getCardTier(),
                true,
                now
        );
    }
}
