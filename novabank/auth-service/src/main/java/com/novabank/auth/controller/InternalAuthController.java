package com.novabank.auth.controller;

import com.novabank.auth.domain.KycStatus;
import com.novabank.auth.dto.ReauthRequest;
import com.novabank.auth.exception.AuthDomainException;
import com.novabank.auth.service.AuthService;
import com.novabank.auth.service.ProfileService;
import com.novabank.shared.error.ErrorCode;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/internal/v1/auth")
public class InternalAuthController {

    private final AuthService authService;
    private final ProfileService profileService;
    private final String internalApiKey;

    public InternalAuthController(
            AuthService authService,
            ProfileService profileService,
            @Value("${novabank.auth.internal-api-key}") String internalApiKey
    ) {
        this.authService = authService;
        this.profileService = profileService;
        this.internalApiKey = internalApiKey;
    }

    @PostMapping("/users/{userId}/verify-password")
    public Map<String, Boolean> verifyPassword(
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String apiKey,
            @PathVariable UUID userId,
            @Valid @RequestBody ReauthRequest request
    ) {
        checkKey(apiKey);
        authService.verifyCurrentPassword(userId, request.password());
        return Map.of("verified", true);
    }

    @PostMapping("/users/{userId}/kyc")
    public Map<String, String> updateKyc(
            @RequestHeader(value = "X-Internal-Api-Key", required = false) String apiKey,
            @PathVariable UUID userId,
            @RequestParam KycStatus status
    ) {
        checkKey(apiKey);
        profileService.updateKycStatus(userId, status);
        return Map.of("status", status.name());
    }

    private void checkKey(String apiKey) {
        if (apiKey == null || !apiKey.equals(internalApiKey)) {
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.UNAUTHORIZED, "Invalid internal API key");
        }
    }
}
