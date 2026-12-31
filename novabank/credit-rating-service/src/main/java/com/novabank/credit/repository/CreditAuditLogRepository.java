package com.novabank.credit.repository;

import com.novabank.credit.domain.CreditAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CreditAuditLogRepository extends JpaRepository<CreditAuditLogEntity, UUID> {
    Optional<CreditAuditLogEntity> findFirstByApplicationIdOrderByCreatedAtDesc(UUID applicationId);
}
