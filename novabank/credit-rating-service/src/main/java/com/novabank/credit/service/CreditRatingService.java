package com.novabank.credit.service;

import com.novabank.credit.dto.CreditScoreResponse;
import com.novabank.credit.dto.SeedCreditScoreRequest;
import com.novabank.shared.event.ApplicationSubmittedEvent;

import java.util.UUID;

public interface CreditRatingService {

    void processApplicationSubmitted(UUID eventId, String correlationId, ApplicationSubmittedEvent event);

    CreditScoreResponse getByApplicationId(UUID applicationId);

    CreditScoreResponse seedScore(SeedCreditScoreRequest request, String correlationId);
}
