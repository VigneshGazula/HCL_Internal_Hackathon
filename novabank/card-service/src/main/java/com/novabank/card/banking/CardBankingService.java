package com.novabank.card.banking;

import com.novabank.card.activation.PinPolicyValidator;
import com.novabank.card.audit.CardAuditService;
import com.novabank.card.exception.CardDomainException;
import com.novabank.card.provisioning.CardEntity;
import com.novabank.card.provisioning.CardRepository;
import com.novabank.card.provisioning.LuhnCardNumberGenerator;
import com.novabank.card.provisioning.PinGenerator;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.security.AesGcmEncryptor;
import com.novabank.shared.security.HmacHasher;
import com.novabank.shared.security.MaskingUtils;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class CardBankingService {

    public record CardSummaryDto(
            UUID id,
            UUID applicationId,
            String cardTier,
            String maskedCardNumber,
            String cardLast4,
            BigDecimal creditLimitUsd,
            BigDecimal currentBalanceUsd,
            BigDecimal availableCreditUsd,
            BigDecimal dailySpendLimitUsd,
            BigDecimal monthlySpendLimitUsd,
            boolean onlineEnabled,
            boolean internationalEnabled,
            boolean frozen,
            boolean locked,
            boolean credentialsRevealed,
            boolean firstLoginComplete,
            String cardStatus,
            int expiryMonth,
            int expiryYear,
            long rewardPoints,
            LocalDate statementDueDate,
            BigDecimal minimumDueUsd,
            Instant createdAt
    ) {}

    public record CardControlsRequest(
            BigDecimal dailySpendLimitUsd,
            BigDecimal monthlySpendLimitUsd,
            boolean onlineEnabled,
            boolean internationalEnabled
    ) {}

    public record ChangeActivePinRequest(
            String currentPin,
            String newPin,
            String confirmPin
    ) {}

    public record BillPaymentRequest(
            String paymentType,
            BigDecimal customAmountUsd
    ) {}

    public record RedeemRewardsRequest(
            long points,
            String rewardType
    ) {}

    public record LimitIncreaseDto(
            BigDecimal requestedLimitUsd,
            String reason
    ) {}

    private final CardRepository cardRepository;
    private final CardTransactionRepository transactionRepository;
    private final BillPaymentRepository billPaymentRepository;
    private final RewardRedemptionRepository redemptionRepository;
    private final LimitIncreaseRequestRepository limitIncreaseRepository;
    private final PasswordEncoder passwordEncoder;
    private final PinPolicyValidator pinPolicyValidator;
    private final LuhnCardNumberGenerator cardNumberGenerator;
    private final PinGenerator pinGenerator;
    private final AesGcmEncryptor encryptor;
    private final HmacHasher hmacHasher;
    private final CardAuditService auditService;
    private final StatementPdfService statementPdfService;

    public CardBankingService(
            CardRepository cardRepository,
            CardTransactionRepository transactionRepository,
            BillPaymentRepository billPaymentRepository,
            RewardRedemptionRepository redemptionRepository,
            LimitIncreaseRequestRepository limitIncreaseRepository,
            PasswordEncoder passwordEncoder,
            PinPolicyValidator pinPolicyValidator,
            LuhnCardNumberGenerator cardNumberGenerator,
            PinGenerator pinGenerator,
            AesGcmEncryptor encryptor,
            HmacHasher hmacHasher,
            CardAuditService auditService,
            StatementPdfService statementPdfService
    ) {
        this.cardRepository = cardRepository;
        this.transactionRepository = transactionRepository;
        this.billPaymentRepository = billPaymentRepository;
        this.redemptionRepository = redemptionRepository;
        this.limitIncreaseRepository = limitIncreaseRepository;
        this.passwordEncoder = passwordEncoder;
        this.pinPolicyValidator = pinPolicyValidator;
        this.cardNumberGenerator = cardNumberGenerator;
        this.pinGenerator = pinGenerator;
        this.encryptor = encryptor;
        this.hmacHasher = hmacHasher;
        this.auditService = auditService;
        this.statementPdfService = statementPdfService;
    }

    @Transactional(readOnly = true)
    public List<CardSummaryDto> getMyCards(UUID userId) {
        return cardRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public CardSummaryDto getCard(UUID cardId, UUID userId, boolean isAdmin) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        return toSummary(card);
    }

    @Transactional
    public CardSummaryDto freezeCard(UUID cardId, UUID userId, boolean isAdmin, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        ensureNotLostOrReplaced(card);
        card.freeze(Instant.now());
        cardRepository.save(card);
        auditService.record(card.getApplicationId(), card.getId(), "CARD_FROZEN", "SUCCESS",
                "Card ending " + card.getCardLast4() + " frozen", correlationId);
        return toSummary(card);
    }

    @Transactional
    public CardSummaryDto unfreezeCard(UUID cardId, UUID userId, boolean isAdmin, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        ensureNotLostOrReplaced(card);
        card.unfreeze(Instant.now());
        cardRepository.save(card);
        auditService.record(card.getApplicationId(), card.getId(), "CARD_UNFROZEN", "SUCCESS",
                "Card ending " + card.getCardLast4() + " unfrozen", correlationId);
        return toSummary(card);
    }

    @Transactional
    public CardSummaryDto reportLost(UUID cardId, UUID userId, boolean isAdmin, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        card.reportLost(Instant.now());
        cardRepository.save(card);
        auditService.record(card.getApplicationId(), card.getId(), "CARD_REPORTED_LOST", "SUCCESS",
                "Card ending " + card.getCardLast4() + " reported lost", correlationId);
        return toSummary(card);
    }

    @Transactional
    public CardSummaryDto requestReplacement(UUID cardId, UUID userId, boolean isAdmin, String correlationId) {
        CardEntity oldCard = requireOwnedCard(cardId, userId, isAdmin);
        Instant now = Instant.now();
        oldCard.markReplaced(now);
        cardRepository.save(oldCard);

        String newCardNumber = cardNumberGenerator.generate();
        while (cardRepository.existsByCardNumberHash(hmacHasher.hashNormalized(newCardNumber))) {
            newCardNumber = cardNumberGenerator.generate();
        }
        String firstTimePin = pinGenerator.generateFourDigitPin();
        LocalDate expiry = LocalDate.now().plusYears(4);

        CardEntity replacement = new CardEntity(
                UUID.randomUUID(),
                UUID.randomUUID(), // distinct application reference for replacement uniqueness
                oldCard.getDecisionId(),
                oldCard.getIdentityDocHash(),
                encryptor.encrypt(newCardNumber),
                hmacHasher.hashNormalized(newCardNumber),
                MaskingUtils.last4(newCardNumber),
                oldCard.getCardTier(),
                oldCard.getCreditLimitUsd(),
                passwordEncoder.encode(firstTimePin),
                encryptor.encrypt(firstTimePin),
                expiry.getMonthValue(),
                expiry.getYear(),
                now
        );
        replacement.setUserId(oldCard.getUserId());
        replacement.seedStatementState(oldCard.getCurrentBalanceUsd(), oldCard.getMinimumDueUsd(),
                oldCard.getStatementDueDate(), oldCard.getRewardPoints(), now);
        cardRepository.save(replacement);

        auditService.record(oldCard.getApplicationId(), replacement.getId(), "CARD_REPLACED", "SUCCESS",
                "Issued replacement card ending " + replacement.getCardLast4() + " for lost/old ending " + oldCard.getCardLast4(), correlationId);
        return toSummary(replacement);
    }

    @Transactional
    public void changeActivePin(UUID cardId, UUID userId, boolean isAdmin, ChangeActivePinRequest req, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        ensureNotLostOrReplaced(card);
        if (!passwordEncoder.matches(req.currentPin(), card.getPinHash())) {
            throw new CardDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Current PIN is incorrect");
        }
        var policyErr = pinPolicyValidator.validate(req.currentPin(), req.newPin(), req.confirmPin());
        if (policyErr.isPresent()) {
            throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.INVALID_PIN_POLICY, policyErr.get());
        }
        card.updatePin(passwordEncoder.encode(req.newPin()), Instant.now());
        cardRepository.save(card);
        auditService.record(card.getApplicationId(), card.getId(), "ACTIVE_PIN_CHANGED", "SUCCESS",
                "PIN changed for card ending " + card.getCardLast4(), correlationId);
    }

    @Transactional
    public CardSummaryDto updateControls(UUID cardId, UUID userId, boolean isAdmin, CardControlsRequest req, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        ensureNotLostOrReplaced(card);
        if (req.dailySpendLimitUsd().compareTo(BigDecimal.ZERO) <= 0 || req.monthlySpendLimitUsd().compareTo(req.dailySpendLimitUsd()) < 0) {
            throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR,
                    "Daily limit must be positive and monthly limit must be >= daily limit");
        }
        card.updateControls(req.dailySpendLimitUsd(), req.monthlySpendLimitUsd(), req.onlineEnabled(), req.internationalEnabled(), Instant.now());
        cardRepository.save(card);
        auditService.record(card.getApplicationId(), card.getId(), "CARD_CONTROLS_UPDATED", "SUCCESS",
                "Updated controls for card ending " + card.getCardLast4(), correlationId);
        return toSummary(card);
    }

    @Transactional
    public void seedDemoTransactionsIfEmpty(CardEntity card) {
        if (!transactionRepository.findByCardIdOrderByOccurredAtDesc(card.getId()).isEmpty()) {
            return;
        }
        Instant now = Instant.now();
        List<CardTransactionEntity> demo = List.of(
                new CardTransactionEntity(UUID.randomUUID(), card.getId(), card.getUserId(),
                        "Blue Bottle Coffee", "DINING", new BigDecimal("14.50"), "PURCHASE", "POSTED", "Morning espresso", now.minus(1, ChronoUnit.DAYS)),
                new CardTransactionEntity(UUID.randomUUID(), card.getId(), card.getUserId(),
                        "Whole Foods Market", "GROCERIES", new BigDecimal("128.40"), "PURCHASE", "POSTED", "Weekly groceries", now.minus(3, ChronoUnit.DAYS)),
                new CardTransactionEntity(UUID.randomUUID(), card.getId(), card.getUserId(),
                        "CloudStream Pro", "SUBSCRIPTIONS", new BigDecimal("19.99"), "PURCHASE", "POSTED", "Monthly streaming", now.minus(5, ChronoUnit.DAYS)),
                new CardTransactionEntity(UUID.randomUUID(), card.getId(), card.getUserId(),
                        "Delta Air Lines", "TRAVEL", new BigDecimal("412.00"), "PURCHASE", "POSTED", "Domestic flight booking", now.minus(9, ChronoUnit.DAYS)),
                new CardTransactionEntity(UUID.randomUUID(), card.getId(), card.getUserId(),
                        "Metro Transit", "TRANSPORT", new BigDecimal("35.00"), "PURCHASE", "POSTED", "Commuter pass reload", now.minus(12, ChronoUnit.DAYS))
        );
        transactionRepository.saveAll(demo);
        BigDecimal totalBalance = new BigDecimal("609.89");
        BigDecimal minDue = new BigDecimal("35.00");
        card.seedStatementState(totalBalance, minDue, LocalDate.now().plusDays(18), 1850L, now);
        cardRepository.save(card);
    }

    @Transactional(readOnly = true)
    public List<CardTransactionEntity> getTransactions(UUID cardId, UUID userId, boolean isAdmin, String search, String category, String txType) {
        requireOwnedCard(cardId, userId, isAdmin);
        return transactionRepository.findByCardIdOrderByOccurredAtDesc(cardId).stream()
                .filter(tx -> search == null || search.isBlank()
                        || tx.getMerchant().toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT))
                        || (tx.getDescription() != null && tx.getDescription().toLowerCase(Locale.ROOT).contains(search.trim().toLowerCase(Locale.ROOT))))
                .filter(tx -> category == null || category.isBlank() || category.equalsIgnoreCase("ALL")
                        || tx.getCategory().equalsIgnoreCase(category.trim()))
                .filter(tx -> txType == null || txType.isBlank() || txType.equalsIgnoreCase("ALL")
                        || tx.getTxType().equalsIgnoreCase(txType.trim()))
                .toList();
    }

    @Transactional(readOnly = true)
    public byte[] generateStatementPdf(UUID cardId, UUID userId, boolean isAdmin) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        List<CardTransactionEntity> txs = transactionRepository.findByCardIdOrderByOccurredAtDesc(cardId);
        return statementPdfService.generateMonthlyStatement(card, txs);
    }

    @Transactional
    public BillPaymentEntity payBill(UUID cardId, UUID userId, boolean isAdmin, BillPaymentRequest req, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        BigDecimal amount;
        String type = req.paymentType().trim().toUpperCase(Locale.ROOT);
        switch (type) {
            case "MINIMUM" -> amount = card.getMinimumDueUsd();
            case "FULL" -> amount = card.getCurrentBalanceUsd();
            case "CUSTOM" -> amount = req.customAmountUsd();
            default -> throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Unsupported payment type");
        }
        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Payment amount must be greater than zero");
        }
        if (amount.compareTo(card.getCurrentBalanceUsd()) > 0) {
            amount = card.getCurrentBalanceUsd();
        }
        Instant now = Instant.now();
        card.applyPayment(amount, now);
        cardRepository.save(card);

        BillPaymentEntity payment = billPaymentRepository.save(new BillPaymentEntity(
                UUID.randomUUID(), card.getId(), card.getUserId(), amount, type, now
        ));
        transactionRepository.save(new CardTransactionEntity(
                UUID.randomUUID(), card.getId(), card.getUserId(), "NovaBank Bill Pay",
                "PAYMENT", amount, "PAYMENT", "POSTED", type + " statement payment", now
        ));
        auditService.record(card.getApplicationId(), card.getId(), "BILL_PAYMENT", "SUCCESS",
                "Paid $" + amount + " (" + type + ") for card ending " + card.getCardLast4(), correlationId);
        return payment;
    }

    @Transactional(readOnly = true)
    public List<BillPaymentEntity> getPayments(UUID cardId, UUID userId, boolean isAdmin) {
        requireOwnedCard(cardId, userId, isAdmin);
        return billPaymentRepository.findByCardIdOrderByPaidAtDesc(cardId);
    }

    @Transactional
    public RewardRedemptionEntity redeemRewards(UUID cardId, UUID userId, boolean isAdmin, RedeemRewardsRequest req, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        if (req.points() <= 0 || req.points() > card.getRewardPoints()) {
            throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.INSUFFICIENT_REWARDS,
                    "Insufficient reward points for redemption");
        }
        BigDecimal creditValue = BigDecimal.valueOf(req.points()).divide(BigDecimal.valueOf(100));
        Instant now = Instant.now();
        card.redeemRewards(req.points(), creditValue, now);
        cardRepository.save(card);

        RewardRedemptionEntity redemption = redemptionRepository.save(new RewardRedemptionEntity(
                UUID.randomUUID(), card.getId(), card.getUserId(), req.points(), req.rewardType(), creditValue, now
        ));
        auditService.record(card.getApplicationId(), card.getId(), "REWARDS_REDEEMED", "SUCCESS",
                "Redeemed " + req.points() + " points for $" + creditValue + " (" + req.rewardType() + ")", correlationId);
        return redemption;
    }

    @Transactional(readOnly = true)
    public List<RewardRedemptionEntity> getRewardRedemptions(UUID cardId, UUID userId, boolean isAdmin) {
        requireOwnedCard(cardId, userId, isAdmin);
        return redemptionRepository.findByCardIdOrderByRedeemedAtDesc(cardId);
    }

    @Transactional
    public LimitIncreaseRequestEntity requestLimitIncrease(UUID cardId, UUID userId, boolean isAdmin, LimitIncreaseDto req, String correlationId) {
        CardEntity card = requireOwnedCard(cardId, userId, isAdmin);
        ensureNotLostOrReplaced(card);
        if (req.requestedLimitUsd().compareTo(card.getCreditLimitUsd()) <= 0) {
            throw new CardDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR,
                    "Requested limit must exceed current limit");
        }
        LimitIncreaseRequestEntity entity = limitIncreaseRepository.save(new LimitIncreaseRequestEntity(
                UUID.randomUUID(), card.getId(), card.getUserId(), card.getCreditLimitUsd(),
                req.requestedLimitUsd(), req.reason().trim(), Instant.now()
        ));
        auditService.record(card.getApplicationId(), card.getId(), "LIMIT_INCREASE_REQUESTED", "PENDING",
                "Requested limit $" + req.requestedLimitUsd() + " for card ending " + card.getCardLast4(), correlationId);
        return entity;
    }

    @Transactional(readOnly = true)
    public List<LimitIncreaseRequestEntity> getLimitIncreaseRequests(UUID cardId, UUID userId, boolean isAdmin) {
        requireOwnedCard(cardId, userId, isAdmin);
        return limitIncreaseRepository.findByCardIdOrderByCreatedAtDesc(cardId);
    }

    @Transactional(readOnly = true)
    public List<LimitIncreaseRequestEntity> getAllLimitIncreaseRequests() {
        return limitIncreaseRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public LimitIncreaseRequestEntity reviewLimitIncrease(UUID requestId, boolean approved, String adminNote, String correlationId) {
        LimitIncreaseRequestEntity req = limitIncreaseRepository.findById(requestId)
                .orElseThrow(() -> new CardDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Limit request not found"));
        Instant now = Instant.now();
        req.review(approved, adminNote, now);
        limitIncreaseRepository.save(req);

        CardEntity card = cardRepository.findById(req.getCardId())
                .orElseThrow(() -> new CardDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Card not found"));
        if (approved) {
            card.updateCreditLimit(req.getRequestedLimitUsd(), now);
            cardRepository.save(card);
        }
        auditService.record(card.getApplicationId(), card.getId(), "LIMIT_INCREASE_REVIEWED",
                approved ? "APPROVED" : "REJECTED",
                "Admin " + (approved ? "approved" : "rejected") + " limit increase to $" + req.getRequestedLimitUsd(), correlationId);
        return req;
    }

    private CardEntity requireOwnedCard(UUID cardId, UUID userId, boolean isAdmin) {
        CardEntity card = cardRepository.findById(cardId)
                .orElseThrow(() -> new CardDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Card not found"));
        if (!isAdmin && card.getUserId() != null && !card.getUserId().equals(userId)) {
            throw new CardDomainException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "You do not have access to this card");
        }
        return card;
    }

    private void ensureNotLostOrReplaced(CardEntity card) {
        if ("LOST".equals(card.getCardStatus()) || "REPLACED".equals(card.getCardStatus())) {
            throw new CardDomainException(HttpStatus.CONFLICT, ErrorCode.CARD_LOST,
                    "This card is marked as " + card.getCardStatus() + " and cannot be modified");
        }
    }

    private CardSummaryDto toSummary(CardEntity c) {
        BigDecimal available = c.getCreditLimitUsd().subtract(c.getCurrentBalanceUsd()).max(BigDecimal.ZERO);
        return new CardSummaryDto(
                c.getId(),
                c.getApplicationId(),
                c.getCardTier(),
                MaskingUtils.maskCardFromLast4(c.getCardLast4()),
                c.getCardLast4(),
                c.getCreditLimitUsd(),
                c.getCurrentBalanceUsd(),
                available,
                c.getDailySpendLimitUsd(),
                c.getMonthlySpendLimitUsd(),
                c.isOnlineEnabled(),
                c.isInternationalEnabled(),
                c.isFrozen(),
                c.isLocked(),
                c.isCredentialsRevealed(),
                c.isFirstLoginComplete(),
                c.getCardStatus(),
                c.getExpiryMonth(),
                c.getExpiryYear(),
                c.getRewardPoints(),
                c.getStatementDueDate(),
                c.getMinimumDueUsd(),
                c.getCreatedAt()
        );
    }
}
