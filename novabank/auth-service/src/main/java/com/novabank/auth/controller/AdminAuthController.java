package com.novabank.auth.controller;

import com.novabank.auth.domain.AuthAuditLogEntity;
import com.novabank.auth.domain.KycStatus;
import com.novabank.auth.service.AuthService;
import com.novabank.auth.service.ProfileService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/auth")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAuthController {

    private final AuthService authService;
    private final ProfileService profileService;

    public AdminAuthController(AuthService authService, ProfileService profileService) {
        this.authService = authService;
        this.profileService = profileService;
    }

    @GetMapping("/audit-logs")
    public List<AuthAuditLogEntity> auditLogs() {
        return authService.getAllAuditLogs();
    }

    @PostMapping("/users/{userId}/kyc")
    public Map<String, String> updateKyc(@PathVariable UUID userId, @RequestParam KycStatus status) {
        profileService.updateKycStatus(userId, status);
        return Map.of("status", status.name());
    }
}
