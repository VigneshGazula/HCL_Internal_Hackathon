package com.novabank.auth.security;

import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.Map;

@Component
public class RsaKeyProvider {

    private static final String KEY_ID = "novabank-rs256-1";

    private final RSAPublicKey publicKey;
    private final RSAPrivateKey privateKey;
    private final RSAKey rsaJwk;
    private final JWKSet jwkSet;

    public RsaKeyProvider(
            @Value("${novabank.auth.rsa-public-key-pem:}") String publicPem,
            @Value("${novabank.auth.rsa-private-key-pem:}") String privatePem
    ) {
        if (publicPem != null && !publicPem.isBlank() && privatePem != null && !privatePem.isBlank()) {
            this.publicKey = parsePublicKey(publicPem);
            this.privateKey = parsePrivateKey(privatePem);
        } else {
            KeyPair pair = generateKeyPair();
            this.publicKey = (RSAPublicKey) pair.getPublic();
            this.privateKey = (RSAPrivateKey) pair.getPrivate();
        }
        this.rsaJwk = new RSAKey.Builder(this.publicKey)
                .privateKey(this.privateKey)
                .keyID(KEY_ID)
                .build();
        this.jwkSet = new JWKSet(this.rsaJwk.toPublicJWK());
    }

    public RSAPublicKey getPublicKey() { return publicKey; }
    public RSAPrivateKey getPrivateKey() { return privateKey; }
    public String getKeyId() { return KEY_ID; }
    public Map<String, Object> getPublicJwkSet() { return jwkSet.toJSONObject(); }

    private KeyPair generateKeyPair() {
        try {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            return generator.generateKeyPair();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate RSA keypair", ex);
        }
    }

    private RSAPublicKey parsePublicKey(String pem) {
        try {
            String stripped = pem.replace("-----BEGIN PUBLIC KEY-----", "")
                    .replace("-----END PUBLIC KEY-----", "")
                    .replaceAll("\\s+", "");
            byte[] decoded = Base64.getDecoder().decode(stripped);
            return (RSAPublicKey) KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(decoded));
        } catch (Exception ex) {
            throw new IllegalStateException("Invalid RSA public key PEM", ex);
        }
    }

    private RSAPrivateKey parsePrivateKey(String pem) {
        try {
            String stripped = pem.replace("-----BEGIN PRIVATE KEY-----", "")
                    .replace("-----END PRIVATE KEY-----", "")
                    .replaceAll("\\s+", "");
            byte[] decoded = Base64.getDecoder().decode(stripped);
            return (RSAPrivateKey) KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(decoded));
        } catch (Exception ex) {
            throw new IllegalStateException("Invalid RSA private key PEM", ex);
        }
    }
}
