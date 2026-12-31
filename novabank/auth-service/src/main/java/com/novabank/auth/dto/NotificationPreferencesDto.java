package com.novabank.auth.dto;

public record NotificationPreferencesDto(
        boolean emailEnabled,
        boolean inAppEnabled,
        boolean securityAlerts,
        boolean statementAlerts,
        boolean marketingAlerts
) {
}
