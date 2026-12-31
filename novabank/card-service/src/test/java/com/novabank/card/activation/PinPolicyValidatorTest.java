package com.novabank.card.activation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class PinPolicyValidatorTest {

    private final PinPolicyValidator validator = new PinPolicyValidator();

    @Test
    void acceptsValidNonSequentialNonRepeatedDifferentPin() {
        assertThat(validator.validate("4821", "7395", "7395")).isEmpty();
        assertThat(validator.validate("0192", "8462", "8462")).isEmpty();
    }

    @Test
    void rejectsSameAsOldPin() {
        assertThat(validator.validate("7395", "7395", "7395")).isPresent();
    }

    @Test
    void rejectsMismatchedConfirmation() {
        assertThat(validator.validate("4821", "7395", "7396")).isPresent();
    }

    @ParameterizedTest
    @ValueSource(strings = {"123", "12345", "12a4", "0000", "1111", "9999", "0123", "1234", "4567", "9876", "4321"})
    void rejectsInvalidRepeatedOrSequentialPins(String badPin) {
        assertThat(validator.validate("8052", badPin, badPin)).isPresent();
    }
}
