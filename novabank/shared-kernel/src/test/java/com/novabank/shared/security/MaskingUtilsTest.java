package com.novabank.shared.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MaskingUtilsTest {

    @Test
    void masksIdentityAndCardNumbersSafely() {
        assertThat(MaskingUtils.maskIdentity("AB-1234-5678")).isEqualTo("••••5678");
        assertThat(MaskingUtils.last4("4539 1234 5678 9012")).isEqualTo("9012");
        assertThat(MaskingUtils.maskCardNumber("4539123456789012")).isEqualTo("•••• •••• •••• 9012");
        assertThat(MaskingUtils.formatCardNumber("4539123456789012")).isEqualTo("4539 1234 5678 9012");
    }

    @Test
    void handlesShortAndNullValues() {
        assertThat(MaskingUtils.last4(null)).isEqualTo("****");
        assertThat(MaskingUtils.last4("12")).isEqualTo("12");
        assertThat(MaskingUtils.maskCardFromLast4(null)).isEqualTo("•••• •••• •••• ••••");
    }
}
