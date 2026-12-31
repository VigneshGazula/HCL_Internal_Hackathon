package com.novabank.card.banking;

import com.novabank.card.audit.CardAuditLogEntity;
import com.novabank.card.audit.CardAuditLogRepository;
import com.novabank.shared.correlation.CorrelationIdConstants;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCardController {

    private final CardBankingService bankingService;
    private final CardAuditLogRepository auditLogRepository;

    public AdminCardController(CardBankingService bankingService, CardAuditLogRepository auditLogRepository) {
        this.bankingService = bankingService;
        this.auditLogRepository = auditLogRepository;
    }

    public record ReviewLimitRequest(boolean approved, String adminNote) {}

    @GetMapping("/limit-requests")
    public List<LimitIncreaseRequestEntity> listLimitRequests() {
        return bankingService.getAllLimitIncreaseRequests();
    }

    @PostMapping("/limit-requests/{requestId}/review")
    public LimitIncreaseRequestEntity reviewLimitRequest(
            @PathVariable UUID requestId,
            @RequestBody ReviewLimitRequest request,
            @RequestHeader(value = CorrelationIdConstants.CORRELATION_ID_HEADER, required = false) String correlationId
    ) {
        return bankingService.reviewLimitIncrease(requestId, request.approved(), request.adminNote(), correlationId);
    }

    @GetMapping("/cards/audit-logs")
    public List<CardAuditLogEntity> auditLogs() {
        return auditLogRepository.findAll();
    }
}
