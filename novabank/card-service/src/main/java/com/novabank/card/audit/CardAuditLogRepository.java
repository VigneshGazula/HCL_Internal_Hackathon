package com.novabank.card.audit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CardAuditLogRepository extends JpaRepository<CardAuditLogEntity, UUID> {
    List<CardAuditLogEntity> findByApplicationIdOrderByCreatedAtAsc(UUID applicationId);
}
