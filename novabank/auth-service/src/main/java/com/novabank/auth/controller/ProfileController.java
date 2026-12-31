package com.novabank.auth.controller;

import com.novabank.auth.domain.AuthAuditLogEntity;
import com.novabank.auth.dto.NotificationPreferencesDto;
import com.novabank.auth.dto.PhotoUploadRequest;
import com.novabank.auth.dto.UpdateProfileRequest;
import com.novabank.auth.dto.UserProfileResponse;
import com.novabank.auth.service.AuthService;
import com.novabank.auth.service.ProfileService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/profile")
public class ProfileController {

    private final ProfileService profileService;
    private final AuthService authService;

    public ProfileController(ProfileService profileService, AuthService authService) {
        this.profileService = profileService;
        this.authService = authService;
    }

    @GetMapping
    public UserProfileResponse getProfile(@AuthenticationPrincipal Jwt jwt) {
        return profileService.getProfile(UUID.fromString(jwt.getSubject()));
    }

    @PutMapping
    public UserProfileResponse updateProfile(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return profileService.updateProfile(UUID.fromString(jwt.getSubject()), request);
    }

    @PostMapping("/photo")
    public UserProfileResponse uploadPhoto(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PhotoUploadRequest request
    ) {
        return profileService.uploadPhoto(UUID.fromString(jwt.getSubject()), request.photoDataUrl());
    }

    @GetMapping("/notifications")
    public NotificationPreferencesDto getNotificationPreferences(@AuthenticationPrincipal Jwt jwt) {
        return profileService.getNotificationPreferences(UUID.fromString(jwt.getSubject()));
    }

    @PutMapping("/notifications")
    public NotificationPreferencesDto updateNotificationPreferences(
            @AuthenticationPrincipal Jwt jwt,
            @RequestBody NotificationPreferencesDto request
    ) {
        return profileService.updateNotificationPreferences(UUID.fromString(jwt.getSubject()), request);
    }

    @GetMapping("/activity")
    public List<AuthAuditLogEntity> myAuthActivity(@AuthenticationPrincipal Jwt jwt) {
        return authService.getUserAuditLogs(UUID.fromString(jwt.getSubject()));
    }
}
