package com.novabank.shared.event;

public final class KafkaTopics {

    public static final String APPLICATION_SUBMITTED = "novabank.application.submitted";
    public static final String CREDIT_SCORED = "novabank.credit.scored";
    public static final String CARD_DECIDED = "novabank.card.decided";
    public static final String CARD_OFFER_RESPONDED = "novabank.card.offer-responded";
    public static final String NOTIFICATION_REQUESTED = "novabank.notification.requested";
    public static final String AUDIT_RECORDED = "novabank.audit.recorded";

    public static final String APPLICATION_SUBMITTED_DLT = APPLICATION_SUBMITTED + ".dlt";
    public static final String CREDIT_SCORED_DLT = CREDIT_SCORED + ".dlt";
    public static final String CARD_DECIDED_DLT = CARD_DECIDED + ".dlt";
    public static final String CARD_OFFER_RESPONDED_DLT = CARD_OFFER_RESPONDED + ".dlt";
    public static final String NOTIFICATION_REQUESTED_DLT = NOTIFICATION_REQUESTED + ".dlt";
    public static final String AUDIT_RECORDED_DLT = AUDIT_RECORDED + ".dlt";

    private KafkaTopics() {
    }
}
