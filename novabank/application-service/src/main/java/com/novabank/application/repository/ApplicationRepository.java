package com.novabank.application.repository;

import com.novabank.application.domain.ApplicationEntity;
import com.novabank.application.domain.ApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ApplicationRepository extends JpaRepository<ApplicationEntity, UUID> {
    boolean existsByIdentityDocHashAndStatusIn(String identityDocHash, Collection<ApplicationStatus> statuses);
    List<ApplicationEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);
    List<ApplicationEntity> findAllByOrderByCreatedAtDesc();
}
