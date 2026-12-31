package com.novabank.shared.security;

import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class HmacHasherTest {

    private static final String VALID_KEY = Base64.getEncoder()
            .encodeToString("fedcba9876543210fedcba9876543210".getBytes());

    @Test
    void hashesConsistentlyAcrossFormattingAndCase() {
        HmacHasher hasher = new HmacHasher(VALID_KEY);

        String h1 = hasher.hashNormalized("ab-123 4567");
        String h2 = hasher.hashNormalized("AB1234567");

        assertThat(h1).isEqualTo(h2).hasSize(64);
        assertThat(hasher.matchesNormalized("AB 123-4567", h1)).isTrue();
        assertThat(hasher.matchesNormalized("AB1234568", h1)).isFalse();
    }

    @Test
    void rejectsDifferentKeyResults() {
        String otherKey = Base64.getEncoder()
                .encodeToString("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa".getBytes());
        HmacHasher h1 = new HmacHasher(VALID_KEY);
        HmacHasher h2 = new HmacHasher(otherKey);

        assertThat(h1.hashNormalized("SSN123456789")).isNotEqualTo(h2.hashNormalized("SSN123456789"));
    }

    @Test
    void rejectsShortKey() {
        String shortKey = Base64.getEncoder().encodeToString("tiny".getBytes());
        assertThatThrownBy(() -> new HmacHasher(shortKey))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
