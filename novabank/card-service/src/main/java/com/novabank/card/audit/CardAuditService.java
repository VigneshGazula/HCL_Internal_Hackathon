package com.novabank.card.audit;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class CardAuditService {

    private final CardAuditLogRepository auditLogRepository;

    public CardAuditService(CardAuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void record(UUID applicationId, UUID cardId, String action, String outcome,
                       String details, String correlationId) {
        auditLogRepository.save(new CardAuditLogEntity(
                UUID.randomUUID(),
                applicationId,
                cardId,
                action,
                outcome,
                details,
                correlationId,
                Instant.now()
        ));
    }
}
