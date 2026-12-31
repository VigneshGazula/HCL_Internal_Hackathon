package com.novabank.card.banking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CardTransactionRepository extends JpaRepository<CardTransactionEntity, UUID> {
    List<CardTransactionEntity> findByCardIdOrderByOccurredAtDesc(UUID cardId);
}
