package com.novabank.card.provisioning;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class LuhnCardNumberGeneratorTest {

    @Test
    void generatesValidLuhn16DigitCardsStartingWith4539() {
        LuhnCardNumberGenerator generator = new LuhnCardNumberGenerator();
        for (int i = 0; i < 50; i++) {
            String card = generator.generate();
            assertThat(card).hasSize(16).startsWith("4539").matches("\\d{16}");
            assertThat(LuhnCardNumberGenerator.isValidLuhn(card)).isTrue();
        }
    }

    @Test
    void rejectsInvalidLuhnNumbers() {
        assertThat(LuhnCardNumberGenerator.isValidLuhn("4539000000000000")).isFalse();
        assertThat(LuhnCardNumberGenerator.isValidLuhn("invalid")).isFalse();
        assertThat(LuhnCardNumberGenerator.isValidLuhn(null)).isFalse();
    }
}
