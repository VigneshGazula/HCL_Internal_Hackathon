package com.novabank.shared.security;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Objects;

/**
 * Keyed HMAC-SHA256 blind-index hasher for deterministic lookups and uniqueness checks
 * on sensitive values (identity documents, card numbers) without storing raw values.
 */
public class HmacHasher {

    private static final String ALGORITHM = "HmacSHA256";
    private static final int MIN_KEY_BYTES = 16;

    private final SecretKeySpec keySpec;

    public HmacHasher(String base64Key) {
        Objects.requireNonNull(base64Key, "HMAC key must not be null");
        byte[] keyBytes = Base64.getDecoder().decode(base64Key.trim());
        if (keyBytes.length < MIN_KEY_BYTES) {
            throw new IllegalArgumentException(
                    "HMAC key must decode to at least " + MIN_KEY_BYTES + " bytes, got " + keyBytes.length
            );
        }
        this.keySpec = new SecretKeySpec(keyBytes, ALGORITHM);
    }

    /**
     * Normalizes an identifier by removing spaces/hyphens and upper-casing before hashing.
     */
    public String hashNormalized(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Value to hash must not be null or blank");
        }
        String normalized = normalize(value);
        return hashRaw(normalized);
    }

    public String hashRaw(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Value to hash must not be null or blank");
        }
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(keySpec);
            byte[] digest = mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Failed to compute HMAC hash", e);
        }
    }

    public boolean matchesNormalized(String candidate, String expectedHexHash) {
        if (candidate == null || expectedHexHash == null) {
            return false;
        }
        byte[] actual = hashNormalized(candidate).getBytes(StandardCharsets.UTF_8);
        byte[] expected = expectedHexHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(actual, expected);
    }

    public static String normalize(String value) {
        return value.replaceAll("[\\s-]+", "").toUpperCase(Locale.ROOT);
    }
}
