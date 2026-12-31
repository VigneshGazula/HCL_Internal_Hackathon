package com.novabank.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences", schema = "auth")
public class NotificationPreferenceEntity {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "email_enabled", nullable = false)
    private boolean emailEnabled = true;

    @Column(name = "in_app_enabled", nullable = false)
    private boolean inAppEnabled = true;

    @Column(name = "security_alerts", nullable = false)
    private boolean securityAlerts = true;

    @Column(name = "statement_alerts", nullable = false)
    private boolean statementAlerts = true;

    @Column(name = "marketing_alerts", nullable = false)
    private boolean marketingAlerts = false;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected NotificationPreferenceEntity() {
    }

    public NotificationPreferenceEntity(UUID userId, Instant now) {
        this.userId = userId;
        this.updatedAt = now;
    }

    public UUID getUserId() { return userId; }
    public boolean isEmailEnabled() { return emailEnabled; }
    public boolean isInAppEnabled() { return inAppEnabled; }
    public boolean isSecurityAlerts() { return securityAlerts; }
    public boolean isStatementAlerts() { return statementAlerts; }
    public boolean isMarketingAlerts() { return marketingAlerts; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(boolean emailEnabled, boolean inAppEnabled, boolean securityAlerts,
                       boolean statementAlerts, boolean marketingAlerts, Instant now) {
        this.emailEnabled = emailEnabled;
        this.inAppEnabled = inAppEnabled;
        this.securityAlerts = securityAlerts;
        this.statementAlerts = statementAlerts;
        this.marketingAlerts = marketingAlerts;
        this.updatedAt = now;
    }
}
