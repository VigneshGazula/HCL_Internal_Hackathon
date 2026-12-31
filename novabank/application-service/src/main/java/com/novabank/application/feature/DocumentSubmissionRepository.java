package com.novabank.application.feature;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface DocumentSubmissionRepository extends JpaRepository<DocumentSubmissionEntity, UUID> {
    List<DocumentSubmissionEntity> findByApplicationIdOrderByCreatedAtDesc(UUID applicationId);
    List<DocumentSubmissionEntity> findAllByOrderByCreatedAtDesc();
}
