package com.novabank.credit.repository;

import com.novabank.credit.domain.CreditScoreEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CreditScoreRepository extends JpaRepository<CreditScoreEntity, UUID> {
    Optional<CreditScoreEntity> findByIdentityDocHash(String identityDocHash);
    Optional<CreditScoreEntity> findFirstBySourceApplicationId(UUID applicationId);
}
