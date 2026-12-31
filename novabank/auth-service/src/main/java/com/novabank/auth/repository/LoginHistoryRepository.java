package com.novabank.auth.repository;

import com.novabank.auth.domain.LoginHistoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LoginHistoryRepository extends JpaRepository<LoginHistoryEntity, UUID> {
    List<LoginHistoryEntity> findTop30ByUserIdOrderByCreatedAtDesc(UUID userId);
}
