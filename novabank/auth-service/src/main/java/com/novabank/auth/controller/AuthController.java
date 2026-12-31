package com.novabank.auth.controller;

import com.novabank.auth.dto.ActiveSessionDto;
import com.novabank.auth.dto.AuthTokenResponse;
import com.novabank.auth.dto.ChangePasswordRequest;
import com.novabank.auth.dto.EmailRequest;
import com.novabank.auth.dto.LoginHistoryDto;
import com.novabank.auth.dto.LoginRequest;
import com.novabank.auth.dto.ReauthRequest;
import com.novabank.auth.dto.ResetPasswordRequest;
import com.novabank.auth.dto.SignupRequest;
import com.novabank.auth.dto.UserSummaryDto;
import com.novabank.auth.dto.VerifyEmailRequest;
import com.novabank.auth.security.CookieSupport;
import com.novabank.auth.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final CookieSupport cookieSupport;

    public AuthController(AuthService authService, CookieSupport cookieSupport) {
        this.authService = authService;
        this.cookieSupport = cookieSupport;
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(HttpServletResponse response) {
        String token = cookieSupport.issueCsrfCookie(response);
        return Map.of("csrfToken", token);
    }

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> signup(@Valid @RequestBody SignupRequest request, HttpServletRequest httpRequest) {
        UserSummaryDto user = authService.signup(request, httpRequest);
        return Map.of(
                "message", "Account created successfully. You can now sign in.",
                "user", user
        );
    }

    @PostMapping("/verify-email")
    public Map<String, String> verifyEmail(@Valid @RequestBody VerifyEmailRequest request, HttpServletRequest httpRequest) {
        authService.verifyEmail(request.token(), httpRequest);
        return Map.of("message", "Email verified successfully. You can now sign in.");
    }

    @PostMapping("/resend-verification")
    public Map<String, String> resendVerification(@Valid @RequestBody EmailRequest request, HttpServletRequest httpRequest) {
        authService.resendVerification(request.email(), httpRequest);
        return Map.of("message", "If an unverified account exists for that email, a verification link has been sent.");
    }

    @PostMapping("/login")
    public AuthTokenResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        return authService.login(request, httpRequest, httpResponse);
    }

    @PostMapping("/refresh")
    public AuthTokenResponse refresh(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        return authService.refresh(httpRequest, httpResponse);
    }

    @PostMapping("/logout")
    public Map<String, String> logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        authService.logout(httpRequest, httpResponse);
        return Map.of("message", "Signed out");
    }

    @PostMapping("/logout-all")
    public Map<String, String> logoutAll(
            @AuthenticationPrincipal Jwt jwt,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        authService.logoutAll(UUID.fromString(jwt.getSubject()), httpRequest, httpResponse);
        return Map.of("message", "Signed out from all devices");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody EmailRequest request, HttpServletRequest httpRequest) {
        authService.forgotPassword(request.email(), httpRequest);
        return Map.of("message", "If an account exists for that email, a password reset link has been sent.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest request, HttpServletRequest httpRequest) {
        authService.resetPassword(request, httpRequest);
        return Map.of("message", "Password reset successfully. Please sign in with your new password.");
    }

    @PostMapping("/change-password")
    public Map<String, String> changePassword(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        authService.changePassword(UUID.fromString(jwt.getSubject()), request, httpRequest);
        return Map.of("message", "Password updated successfully.");
    }

    @PostMapping("/reauthenticate")
    public Map<String, Object> reauthenticate(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ReauthRequest request
    ) {
        authService.verifyCurrentPassword(UUID.fromString(jwt.getSubject()), request.password());
        return Map.of("verified", true);
    }

    @GetMapping("/sessions")
    public List<ActiveSessionDto> sessions(@AuthenticationPrincipal Jwt jwt, HttpServletRequest httpRequest) {
        return authService.getActiveSessions(UUID.fromString(jwt.getSubject()), httpRequest);
    }

    @DeleteMapping("/sessions/{sessionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeSession(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable UUID sessionId,
            HttpServletRequest httpRequest
    ) {
        authService.revokeSession(UUID.fromString(jwt.getSubject()), sessionId, httpRequest);
    }

    @GetMapping("/login-history")
    public List<LoginHistoryDto> loginHistory(@AuthenticationPrincipal Jwt jwt) {
        return authService.getLoginHistory(UUID.fromString(jwt.getSubject()));
    }
}
