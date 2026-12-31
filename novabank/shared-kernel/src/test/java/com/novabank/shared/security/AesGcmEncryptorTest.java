package com.novabank.shared.security;

import org.junit.jupiter.api.Test;

import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AesGcmEncryptorTest {

    private static final String VALID_KEY = Base64.getEncoder()
            .encodeToString("0123456789abcdef0123456789abcdef".getBytes());

    @Test
    void encryptAndDecryptRoundTrip() {
        AesGcmEncryptor encryptor = new AesGcmEncryptor(VALID_KEY);
        String sensitive = "4539123456789012";

        String encrypted = encryptor.encrypt(sensitive);

        assertThat(encrypted).isNotBlank().doesNotContain(sensitive);
        assertThat(encryptor.decrypt(encrypted)).isEqualTo(sensitive);
    }

    @Test
    void encryptUsesRandomIvSoSameInputProducesDifferentCiphertexts() {
        AesGcmEncryptor encryptor = new AesGcmEncryptor(VALID_KEY);
        String first = encryptor.encrypt("AB1234567");
        String second = encryptor.encrypt("AB1234567");

        assertThat(first).isNotEqualTo(second);
        assertThat(encryptor.decrypt(first)).isEqualTo("AB1234567");
        assertThat(encryptor.decrypt(second)).isEqualTo("AB1234567");
    }

    @Test
    void rejectsWrongKeyLength() {
        String shortKey = Base64.getEncoder().encodeToString("short-key".getBytes());
        assertThatThrownBy(() -> new AesGcmEncryptor(shortKey))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("32 bytes");
    }

    @Test
    void rejectsTamperedCiphertext() {
        AesGcmEncryptor encryptor = new AesGcmEncryptor(VALID_KEY);
        String encrypted = encryptor.encrypt("9876");
        byte[] bytes = Base64.getDecoder().decode(encrypted);
        bytes[bytes.length - 1] ^= 0x01;
        String tampered = Base64.getEncoder().encodeToString(bytes);

        assertThatThrownBy(() -> encryptor.decrypt(tampered))
                .isInstanceOf(IllegalStateException.class);
    }
}
