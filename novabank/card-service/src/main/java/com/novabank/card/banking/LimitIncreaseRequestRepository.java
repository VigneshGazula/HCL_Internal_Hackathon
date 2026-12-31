package com.novabank.card.banking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface LimitIncreaseRequestRepository extends JpaRepository<LimitIncreaseRequestEntity, UUID> {
    List<LimitIncreaseRequestEntity> findByCardIdOrderByCreatedAtDesc(UUID cardId);
    List<LimitIncreaseRequestEntity> findAllByOrderByCreatedAtDesc();
}
