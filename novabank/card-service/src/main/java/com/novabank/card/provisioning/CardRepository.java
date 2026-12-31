package com.novabank.card.provisioning;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CardRepository extends JpaRepository<CardEntity, UUID> {

    Optional<CardEntity> findByApplicationId(UUID applicationId);

    Optional<CardEntity> findByCardNumberHash(String cardNumberHash);

    boolean existsByCardNumberHash(String cardNumberHash);

    List<CardEntity> findByUserIdOrderByCreatedAtDesc(UUID userId);

    long countByUserIdAndCardStatusIn(UUID userId, Collection<String> statuses);

    boolean existsByUserIdAndCardTierAndCardStatusIn(UUID userId, String cardTier, Collection<String> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM CardEntity c WHERE c.applicationId = :applicationId")
    Optional<CardEntity> findByApplicationIdForUpdate(@Param("applicationId") UUID applicationId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM CardEntity c WHERE c.cardNumberHash = :cardNumberHash")
    Optional<CardEntity> findByCardNumberHashForUpdate(@Param("cardNumberHash") String cardNumberHash);
}
