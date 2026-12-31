package com.novabank.card.activation;

import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Enforces NovaBank PIN security policy:
 * - exactly 4 numeric digits
 * - must differ from the old (first-time) PIN
 * - must not be all repeated digits (e.g. 1111)
 * - must not be a sequential ascending or descending pattern (e.g. 1234, 4321, 9876)
 */
@Component
public class PinPolicyValidator {

    public Optional<String> validate(String oldPin, String newPin, String confirmPin) {
        if (newPin == null || !newPin.matches("\\d{4}")) {
            return Optional.of("New PIN must be exactly 4 digits");
        }
        if (!newPin.equals(confirmPin)) {
            return Optional.of("New PIN and confirmation PIN must match");
        }
        if (newPin.equals(oldPin)) {
            return Optional.of("New PIN must differ from the first-time PIN");
        }
        if (isAllRepeatedDigits(newPin)) {
            return Optional.of("New PIN must not consist of repeated digits");
        }
        if (isSequential(newPin)) {
            return Optional.of("New PIN must not be a sequential pattern");
        }
        return Optional.empty();
    }

    private boolean isAllRepeatedDigits(String pin) {
        char first = pin.charAt(0);
        return pin.chars().allMatch(ch -> ch == first);
    }

    private boolean isSequential(String pin) {
        boolean ascending = true;
        boolean descending = true;
        for (int i = 1; i < pin.length(); i++) {
            int diff = pin.charAt(i) - pin.charAt(i - 1);
            if (diff != 1) {
                ascending = false;
            }
            if (diff != -1) {
                descending = false;
            }
        }
        return ascending || descending;
    }
}
