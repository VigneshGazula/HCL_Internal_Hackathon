package com.novabank.card.banking;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface BillPaymentRepository extends JpaRepository<BillPaymentEntity, UUID> {
    List<BillPaymentEntity> findByCardIdOrderByPaidAtDesc(UUID cardId);
}
