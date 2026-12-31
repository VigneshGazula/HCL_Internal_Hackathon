package com.novabank.auth.security;

import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.novabank.auth.domain.UserEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Service
public class JwtService {

    private final RsaKeyProvider keyProvider;
    private final String issuer;
    private final long accessTokenTtlSeconds;

    public JwtService(
            RsaKeyProvider keyProvider,
            @Value("${novabank.auth.issuer}") String issuer,
            @Value("${novabank.auth.access-token-ttl-seconds:900}") long accessTokenTtlSeconds
    ) {
        this.keyProvider = keyProvider;
        this.issuer = issuer;
        this.accessTokenTtlSeconds = accessTokenTtlSeconds;
    }

    public String issueAccessToken(UserEntity user) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(accessTokenTtlSeconds);
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(issuer)
                .subject(user.getId().toString())
                .jwtID(UUID.randomUUID().toString())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(exp))
                .claim("email", user.getEmail())
                .claim("roles", List.of(user.getRole().name()))
                .claim("name", user.getFirstName() + " " + user.getLastName())
                .claim("emailVerified", user.isEmailVerified())
                .build();
        try {
            JWSHeader header = new JWSHeader.Builder(JWSAlgorithm.RS256)
                    .keyID(keyProvider.getKeyId())
                    .type(JOSEObjectType.JWT)
                    .build();
            SignedJWT signedJWT = new SignedJWT(header, claims);
            signedJWT.sign(new RSASSASigner(keyProvider.getPrivateKey()));
            return signedJWT.serialize();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign JWT access token", ex);
        }
    }

    public long getAccessTokenTtlSeconds() {
        return accessTokenTtlSeconds;
    }
}
