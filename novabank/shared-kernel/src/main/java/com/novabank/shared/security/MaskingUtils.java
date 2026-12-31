package com.novabank.shared.security;

/**
 * Utility methods for safely masking sensitive values for display and logging.
 */
public final class MaskingUtils {

    private MaskingUtils() {
    }

    public static String last4(String value) {
        if (value == null || value.isBlank()) {
            return "****";
        }
        String cleaned = value.replaceAll("[\\s-]+", "");
        if (cleaned.length() <= 4) {
            return cleaned;
        }
        return cleaned.substring(cleaned.length() - 4);
    }

    public static String maskIdentity(String value) {
        if (value == null || value.isBlank()) {
            return "****";
        }
        return "••••" + last4(value);
    }

    public static String maskCardFromLast4(String last4) {
        if (last4 == null || last4.isBlank()) {
            return "•••• •••• •••• ••••";
        }
        return "•••• •••• •••• " + last4;
    }

    public static String maskCardNumber(String cardNumber) {
        return maskCardFromLast4(last4(cardNumber));
    }

    public static String formatCardNumber(String cardNumber) {
        if (cardNumber == null) {
            return "";
        }
        String digits = cardNumber.replaceAll("\\D", "");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            if (i > 0 && i % 4 == 0) {
                sb.append(' ');
            }
            sb.append(digits.charAt(i));
        }
        return sb.toString();
    }
}
