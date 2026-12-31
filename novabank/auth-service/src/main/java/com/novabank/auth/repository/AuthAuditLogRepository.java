package com.novabank.auth.repository;

import com.novabank.auth.domain.AuthAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AuthAuditLogRepository extends JpaRepository<AuthAuditLogEntity, UUID> {
    List<AuthAuditLogEntity> findTop100ByUserIdOrderByCreatedAtDesc(UUID userId);
    List<AuthAuditLogEntity> findTop200ByOrderByCreatedAtDesc();
}
