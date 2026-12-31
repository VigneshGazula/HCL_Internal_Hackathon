package com.novabank.card.provisioning;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Generates Luhn-valid 16-digit test card numbers (Visa test IIN prefix 4539).
 */
@Component
public class LuhnCardNumberGenerator {

    private static final String PREFIX = "4539";
    private static final int TOTAL_LENGTH = 16;
    private final SecureRandom secureRandom = new SecureRandom();

    public String generate() {
        StringBuilder digits = new StringBuilder(PREFIX);
        while (digits.length() < TOTAL_LENGTH - 1) {
            digits.append(secureRandom.nextInt(10));
        }
        int checkDigit = computeCheckDigit(digits.toString());
        digits.append(checkDigit);
        return digits.toString();
    }

    public static int computeCheckDigit(String partialNumber) {
        int sum = 0;
        boolean doubleDigit = true;
        for (int i = partialNumber.length() - 1; i >= 0; i--) {
            int digit = partialNumber.charAt(i) - '0';
            if (doubleDigit) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }
            sum += digit;
            doubleDigit = !doubleDigit;
        }
        return (10 - (sum % 10)) % 10;
    }

    public static boolean isValidLuhn(String number) {
        if (number == null) {
            return false;
        }
        String digits = number.replaceAll("[\\s-]+", "");
        if (!digits.matches("\\d{13,19}")) {
            return false;
        }
        int sum = 0;
        boolean doubleDigit = false;
        for (int i = digits.length() - 1; i >= 0; i--) {
            int digit = digits.charAt(i) - '0';
            if (doubleDigit) {
                digit *= 2;
                if (digit > 9) {
                    digit -= 9;
                }
            }
            sum += digit;
            doubleDigit = !doubleDigit;
        }
        return sum % 10 == 0;
    }
}
