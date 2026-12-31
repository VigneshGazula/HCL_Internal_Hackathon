package com.novabank.application.domain;

public enum ApplicationStatus {
    SUBMITTED,
    CREDIT_CHECK_PENDING,
    SCORED,
    OFFER_PENDING,
    APPROVED,
    DOCUMENTS_REQUIRED,
    DECLINED_BY_USER,
    REJECTED;

    public boolean isActive() {
        return this == SUBMITTED || this == CREDIT_CHECK_PENDING || this == SCORED || this == OFFER_PENDING;
    }
}
