package com.novabank.shared.validation;

import java.time.LocalDate;
import java.time.Period;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Shared validation constants and helpers kept strictly in sync with frontend Zod schemas.
 */
public final class ValidationRules {

    public static final String NAME_REGEX = "^[A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u00FF][A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u00FF\\s'-]{1,59}$";
    public static final String PHONE_REGEX = "^\\+[1-9]\\d{6,14}$";
    public static final String PASSWORD_REGEX = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,64}$";
    public static final String SSN_REGEX = "^(\\d{3}-\\d{2}-\\d{4}|\\d{9})$";
    public static final String PASSPORT_REGEX = "^[A-Z0-9]{6,9}$";
    public static final String DRIVER_LICENSE_REGEX = "^[A-Z0-9-]{5,20}$";
    public static final String NATIONAL_ID_REGEX = "^[A-Z0-9-]{6,20}$";

    private static final Pattern SSN_PATTERN = Pattern.compile(SSN_REGEX);
    private static final Pattern PASSPORT_PATTERN = Pattern.compile(PASSPORT_REGEX);
    private static final Pattern DRIVER_LICENSE_PATTERN = Pattern.compile(DRIVER_LICENSE_REGEX);
    private static final Pattern NATIONAL_ID_PATTERN = Pattern.compile(NATIONAL_ID_REGEX);

    private ValidationRules() {
    }

    public static boolean isAdult(LocalDate dateOfBirth) {
        if (dateOfBirth == null) {
            return false;
        }
        return Period.between(dateOfBirth, LocalDate.now()).getYears() >= 18;
    }

    public static boolean isValidIdentityDocument(String docType, String docNumber) {
        if (docType == null || docNumber == null || docNumber.isBlank()) {
            return false;
        }
        String normalized = docNumber.trim().toUpperCase(Locale.ROOT);
        return switch (docType.trim().toUpperCase(Locale.ROOT)) {
            case "SSN" -> SSN_PATTERN.matcher(normalized).matches();
            case "PASSPORT" -> PASSPORT_PATTERN.matcher(normalized).matches();
            case "DRIVER_LICENSE" -> DRIVER_LICENSE_PATTERN.matcher(normalized).matches();
            case "NATIONAL_ID" -> NATIONAL_ID_PATTERN.matcher(normalized).matches();
            default -> false;
        };
    }

    public static String identityDocumentFormatHint(String docType) {
        if (docType == null) {
            return "Invalid identity document format";
        }
        return switch (docType.trim().toUpperCase(Locale.ROOT)) {
            case "SSN" -> "SSN must be 9 digits or formatted as XXX-XX-XXXX";
            case "PASSPORT" -> "Passport must be 6-9 uppercase letters or digits";
            case "DRIVER_LICENSE" -> "Driver license must be 5-20 uppercase letters, digits, or hyphens";
            case "NATIONAL_ID" -> "National ID must be 6-20 uppercase letters, digits, or hyphens";
            default -> "Unsupported identity document type";
        };
    }
}
