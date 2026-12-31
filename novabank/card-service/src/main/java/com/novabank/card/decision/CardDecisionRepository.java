package com.novabank.card.decision;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CardDecisionRepository extends JpaRepository<CardDecisionEntity, UUID> {
    Optional<CardDecisionEntity> findByApplicationId(UUID applicationId);
}
