package com.novabank.application.repository;

import com.novabank.application.domain.ApplicationAuditLogEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ApplicationAuditLogRepository extends JpaRepository<ApplicationAuditLogEntity, UUID> {
    List<ApplicationAuditLogEntity> findByApplicationIdOrderByCreatedAtAsc(UUID applicationId);
}
