package com.novabank.card.banking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RewardRedemptionRepository extends JpaRepository<RewardRedemptionEntity, UUID> {
    List<RewardRedemptionEntity> findByCardIdOrderByRedeemedAtDesc(UUID cardId);
}
