package com.novabank.card.banking;

import com.novabank.shared.correlation.CorrelationIdConstants;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cards")
public class CardBankingController {

    private final CardBankingService bankingService;

    public CardBankingController(CardBankingService bankingService) {
        this.bankingService = bankingService;
    }

    @GetMapping("/my")
    public List<CardBankingService.CardSummaryDto> myCards(@AuthenticationPrincipal Jwt jwt) {
        return bankingService.getMyCards(UUID.fromString(jwt.getSubject()));
    }

    @GetMapping("/{cardId}")
    public CardBankingService.CardSummaryDto getCard(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID cardId) {
        return bankingService.getCard(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
    }

    @PostMapping("/{cardId}/freeze")
    public CardBankingService.CardSummaryDto freeze(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.freezeCard(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), correlationId);
    }

    @PostMapping("/{cardId}/unfreeze")
    public CardBankingService.CardSummaryDto unfreeze(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.unfreezeCard(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), correlationId);
    }

    @PostMapping("/{cardId}/report-lost")
    public CardBankingService.CardSummaryDto reportLost(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.reportLost(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), correlationId);
    }

    @PostMapping("/{cardId}/replace")
    public CardBankingService.CardSummaryDto replace(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.requestReplacement(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), correlationId);
    }

    @PostMapping("/{cardId}/pin")
    public ResponseEntity<Void> changePin(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestBody CardBankingService.ChangeActivePinRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        bankingService.changeActivePin(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), request, correlationId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{cardId}/controls")
    public CardBankingService.CardSummaryDto updateControls(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestBody CardBankingService.CardControlsRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.updateControls(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), request, correlationId);
    }

    @GetMapping("/{cardId}/transactions")
    public List<CardTransactionEntity> transactions(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String txType
    ) {
        return bankingService.getTransactions(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), search, category, txType);
    }

    @GetMapping("/{cardId}/statement/pdf")
    public ResponseEntity<byte[]> statementPdf(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID cardId) {
        byte[] pdf = bankingService.generateStatementPdf(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=novabank-statement-" + cardId + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }

    @PostMapping("/{cardId}/payments")
    public BillPaymentEntity payBill(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestBody CardBankingService.BillPaymentRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.payBill(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), request, correlationId);
    }

    @GetMapping("/{cardId}/payments")
    public List<BillPaymentEntity> payments(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID cardId) {
        return bankingService.getPayments(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
    }

    @PostMapping("/{cardId}/rewards/redeem")
    public RewardRedemptionEntity redeemRewards(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestBody CardBankingService.RedeemRewardsRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.redeemRewards(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), request, correlationId);
    }

    @GetMapping("/{cardId}/rewards/redemptions")
    public List<RewardRedemptionEntity> rewardRedemptions(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID cardId) {
        return bankingService.getRewardRedemptions(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
    }

    @PostMapping("/{cardId}/limit-increase")
    public LimitIncreaseRequestEntity requestLimitIncrease(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID cardId,
            @RequestBody CardBankingService.LimitIncreaseDto request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.requestLimitIncrease(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt), request, correlationId);
    }

    @GetMapping("/{cardId}/limit-increase")
    public List<LimitIncreaseRequestEntity> limitIncreaseRequests(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID cardId) {
        return bankingService.getLimitIncreaseRequests(cardId, UUID.fromString(jwt.getSubject()), isAdmin(jwt));
    }

    private boolean isAdmin(Jwt jwt) {
        Object roles = jwt != null ? jwt.getClaim("roles") : null;
        return roles instanceof Collection<?> col && col.stream().anyMatch(r -> "ADMIN".equalsIgnoreCase(r.toString()));
    }
}
