package com.novabank.auth.service;

import com.novabank.auth.domain.AuthAuditLogEntity;
import com.novabank.auth.domain.EmailVerificationTokenEntity;
import com.novabank.auth.domain.LoginHistoryEntity;
import com.novabank.auth.domain.NotificationPreferenceEntity;
import com.novabank.auth.domain.PasswordResetTokenEntity;
import com.novabank.auth.domain.RefreshTokenEntity;
import com.novabank.auth.domain.Role;
import com.novabank.auth.domain.UserEntity;
import com.novabank.auth.dto.ActiveSessionDto;
import com.novabank.auth.dto.AuthTokenResponse;
import com.novabank.auth.dto.ChangePasswordRequest;
import com.novabank.auth.dto.LoginHistoryDto;
import com.novabank.auth.dto.LoginRequest;
import com.novabank.auth.dto.ResetPasswordRequest;
import com.novabank.auth.dto.SignupRequest;
import com.novabank.auth.dto.UserSummaryDto;
import com.novabank.auth.exception.AuthDomainException;
import com.novabank.auth.repository.AuthAuditLogRepository;
import com.novabank.auth.repository.EmailVerificationTokenRepository;
import com.novabank.auth.repository.LoginHistoryRepository;
import com.novabank.auth.repository.NotificationPreferenceRepository;
import com.novabank.auth.repository.PasswordResetTokenRepository;
import com.novabank.auth.repository.RefreshTokenRepository;
import com.novabank.auth.repository.UserRepository;
import com.novabank.auth.security.CookieSupport;
import com.novabank.auth.security.JwtService;
import com.novabank.auth.security.TokenHashSupport;
import com.novabank.shared.correlation.CorrelationIdConstants;
import com.novabank.shared.error.ErrorCode;
import com.novabank.shared.validation.ValidationRules;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EmailVerificationTokenRepository verificationTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final NotificationPreferenceRepository notificationPreferenceRepository;
    private final LoginHistoryRepository loginHistoryRepository;
    private final AuthAuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CookieSupport cookieSupport;
    private final EmailService emailService;
    private final long refreshTtlSeconds;
    private final int maxFailedAttempts;
    private final long lockoutMinutes;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            EmailVerificationTokenRepository verificationTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            NotificationPreferenceRepository notificationPreferenceRepository,
            LoginHistoryRepository loginHistoryRepository,
            AuthAuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CookieSupport cookieSupport,
            EmailService emailService,
            @Value("${novabank.auth.refresh-token-ttl-seconds:604800}") long refreshTtlSeconds,
            @Value("${novabank.auth.max-failed-attempts:5}") int maxFailedAttempts,
            @Value("${novabank.auth.lockout-minutes:15}") long lockoutMinutes
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.notificationPreferenceRepository = notificationPreferenceRepository;
        this.loginHistoryRepository = loginHistoryRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.cookieSupport = cookieSupport;
        this.emailService = emailService;
        this.refreshTtlSeconds = refreshTtlSeconds;
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockoutMinutes = lockoutMinutes;
    }

    @Transactional
    public UserSummaryDto signup(SignupRequest req, HttpServletRequest httpRequest) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Password confirmation does not match");
        }
        if (!ValidationRules.isAdult(req.dateOfBirth())) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Applicant must be 18 years or older");
        }
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new AuthDomainException(HttpStatus.CONFLICT, ErrorCode.EMAIL_ALREADY_EXISTS, "An account with this email already exists");
        }

        Instant now = Instant.now();
        UUID userId = UUID.randomUUID();
        UserEntity user = new UserEntity(
                userId,
                email,
                passwordEncoder.encode(req.password()),
                req.firstName().trim(),
                req.lastName().trim(),
                req.phone().trim(),
                req.dateOfBirth(),
                Role.CUSTOMER,
                now
        );
        userRepository.save(user);
        notificationPreferenceRepository.save(new NotificationPreferenceEntity(userId, now));

        String rawVerifyToken = TokenHashSupport.generateOpaqueToken();
        verificationTokenRepository.save(new EmailVerificationTokenEntity(
                UUID.randomUUID(),
                userId,
                TokenHashSupport.sha256Hex(rawVerifyToken),
                now.plusSeconds(86400),
                now
        ));

        emailService.sendVerificationEmail(email, user.getFirstName(), rawVerifyToken);
        audit(userId, "USER_SIGNED_UP", "SUCCESS", "Account registered; verification email dispatched", clientIp(httpRequest), now);
        return toSummary(user);
    }

    @Transactional
    public void verifyEmail(String rawToken, HttpServletRequest httpRequest) {
        Instant now = Instant.now();
        String hash = TokenHashSupport.sha256Hex(rawToken);
        EmailVerificationTokenEntity token = verificationTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.TOKEN_INVALID, "Invalid or expired verification token"));
        if (!token.isValid(now)) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.TOKEN_EXPIRED, "Verification token has expired or already been used");
        }
        UserEntity user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Account not found"));
        token.markUsed(now);
        user.markEmailVerified(now);
        verificationTokenRepository.save(token);
        userRepository.save(user);
        audit(user.getId(), "EMAIL_VERIFIED", "SUCCESS", "Email verified", clientIp(httpRequest), now);
    }

    @Transactional
    public void resendVerification(String rawEmail, HttpServletRequest httpRequest) {
        String email = rawEmail.trim().toLowerCase(Locale.ROOT);
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            if (!user.isEmailVerified()) {
                Instant now = Instant.now();
                String rawVerifyToken = TokenHashSupport.generateOpaqueToken();
                verificationTokenRepository.save(new EmailVerificationTokenEntity(
                        UUID.randomUUID(),
                        user.getId(),
                        TokenHashSupport.sha256Hex(rawVerifyToken),
                        now.plusSeconds(86400),
                        now
                ));
                emailService.sendVerificationEmail(user.getEmail(), user.getFirstName(), rawVerifyToken);
                audit(user.getId(), "VERIFICATION_RESENT", "SUCCESS", "Verification email resent", clientIp(httpRequest), now);
            }
        });
    }

    @Transactional(noRollbackFor = AuthDomainException.class)
    public AuthTokenResponse login(LoginRequest req, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Instant now = Instant.now();
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        String ip = clientIp(httpRequest);
        String ua = userAgent(httpRequest);

        Optional<UserEntity> maybeUser = userRepository.findByEmailIgnoreCase(email);
        if (maybeUser.isEmpty()) {
            loginHistoryRepository.save(new LoginHistoryEntity(UUID.randomUUID(), null, email, false, "INVALID_CREDENTIALS", ip, ua, now));
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Invalid email or password");
        }

        UserEntity user = maybeUser.get();
        if (user.isLocked(now)) {
            loginHistoryRepository.save(new LoginHistoryEntity(UUID.randomUUID(), user.getId(), email, false, "ACCOUNT_LOCKED", ip, ua, now));
            audit(user.getId(), "LOGIN_BLOCKED", "LOCKED", "Account temporarily locked after failed attempts", ip, now);
            throw new AuthDomainException(HttpStatus.LOCKED, ErrorCode.ACCOUNT_LOCKED, "Account temporarily locked due to multiple failed attempts. Please try again later.");
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            user.recordFailedLogin(maxFailedAttempts, lockoutMinutes, now);
            userRepository.save(user);
            loginHistoryRepository.save(new LoginHistoryEntity(UUID.randomUUID(), user.getId(), email, false, "INVALID_CREDENTIALS", ip, ua, now));
            audit(user.getId(), "LOGIN_FAILED", "FAILURE", "Failed login attempt", ip, now);
            if (user.isLocked(now)) {
                throw new AuthDomainException(HttpStatus.LOCKED, ErrorCode.ACCOUNT_LOCKED, "Account temporarily locked due to multiple failed attempts. Please try again later.");
            }
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Invalid email or password");
        }

        user.resetFailedLogins(now);
        userRepository.save(user);

        UUID familyId = UUID.randomUUID();
        String rawRefresh = TokenHashSupport.generateOpaqueToken();
        RefreshTokenEntity refreshEntity = new RefreshTokenEntity(
                UUID.randomUUID(),
                user.getId(),
                familyId,
                TokenHashSupport.sha256Hex(rawRefresh),
                ua,
                ip,
                now.plusSeconds(refreshTtlSeconds),
                now
        );
        refreshTokenRepository.save(refreshEntity);

        cookieSupport.setRefreshCookie(httpResponse, rawRefresh);
        cookieSupport.issueCsrfCookie(httpResponse);

        loginHistoryRepository.save(new LoginHistoryEntity(UUID.randomUUID(), user.getId(), email, true, null, ip, ua, now));
        audit(user.getId(), "LOGIN_SUCCESS", "SUCCESS", "User signed in", ip, now);

        String accessToken = jwtService.issueAccessToken(user);
        return new AuthTokenResponse(accessToken, jwtService.getAccessTokenTtlSeconds(), "Bearer", toSummary(user));
    }

    @Transactional(noRollbackFor = AuthDomainException.class)
    public AuthTokenResponse refresh(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        if (!cookieSupport.validateCsrf(httpRequest)) {
            throw new AuthDomainException(HttpStatus.FORBIDDEN, ErrorCode.CSRF_INVALID, "Invalid or missing CSRF token");
        }
        String rawRefresh = cookieSupport.getCookieValue(httpRequest, CookieSupport.REFRESH_COOKIE_NAME)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.TOKEN_INVALID, "Missing refresh token"));

        Instant now = Instant.now();
        String ip = clientIp(httpRequest);
        String ua = userAgent(httpRequest);
        String hash = TokenHashSupport.sha256Hex(rawRefresh);

        RefreshTokenEntity existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.TOKEN_INVALID, "Invalid refresh token"));

        if (existing.isRevoked()) {
            // Reuse detected: revoke entire token family
            List<RefreshTokenEntity> familyTokens = refreshTokenRepository.findByFamilyIdAndRevokedAtIsNull(existing.getFamilyId());
            for (RefreshTokenEntity token : familyTokens) {
                token.revoke(null, now);
            }
            refreshTokenRepository.saveAll(familyTokens);
            cookieSupport.clearRefreshCookie(httpResponse);
            audit(existing.getUserId(), "REFRESH_TOKEN_REUSE_DETECTED", "REVOKED_FAMILY", "Revoked refresh token family due to reuse", ip, now);
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.REFRESH_TOKEN_REUSED, "Session invalidated for security. Please sign in again.");
        }

        if (existing.isExpired(now)) {
            existing.revoke(null, now);
            refreshTokenRepository.save(existing);
            cookieSupport.clearRefreshCookie(httpResponse);
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.TOKEN_EXPIRED, "Session expired. Please sign in again.");
        }

        UserEntity user = userRepository.findById(existing.getUserId())
                .orElseThrow(() -> new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.TOKEN_INVALID, "User not found"));

        UUID newTokenId = UUID.randomUUID();
        String newRawRefresh = TokenHashSupport.generateOpaqueToken();
        existing.revoke(newTokenId, now);
        refreshTokenRepository.save(existing);

        RefreshTokenEntity rotated = new RefreshTokenEntity(
                newTokenId,
                user.getId(),
                existing.getFamilyId(),
                TokenHashSupport.sha256Hex(newRawRefresh),
                ua,
                ip,
                now.plusSeconds(refreshTtlSeconds),
                now
        );
        refreshTokenRepository.save(rotated);

        cookieSupport.setRefreshCookie(httpResponse, newRawRefresh);
        cookieSupport.issueCsrfCookie(httpResponse);

        String accessToken = jwtService.issueAccessToken(user);
        return new AuthTokenResponse(accessToken, jwtService.getAccessTokenTtlSeconds(), "Bearer", toSummary(user));
    }

    @Transactional
    public void logout(HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        if (!cookieSupport.validateCsrf(httpRequest)) {
            throw new AuthDomainException(HttpStatus.FORBIDDEN, ErrorCode.CSRF_INVALID, "Invalid or missing CSRF token");
        }
        Instant now = Instant.now();
        cookieSupport.getCookieValue(httpRequest, CookieSupport.REFRESH_COOKIE_NAME).ifPresent(raw -> {
            refreshTokenRepository.findByTokenHash(TokenHashSupport.sha256Hex(raw)).ifPresent(token -> {
                token.revoke(null, now);
                refreshTokenRepository.save(token);
                audit(token.getUserId(), "LOGOUT", "SUCCESS", "User signed out", clientIp(httpRequest), now);
            });
        });
        cookieSupport.clearRefreshCookie(httpResponse);
    }

    @Transactional
    public void logoutAll(UUID userId, HttpServletRequest httpRequest, HttpServletResponse httpResponse) {
        Instant now = Instant.now();
        List<RefreshTokenEntity> active = refreshTokenRepository.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(userId);
        for (RefreshTokenEntity token : active) {
            token.revoke(null, now);
        }
        refreshTokenRepository.saveAll(active);
        cookieSupport.clearRefreshCookie(httpResponse);
        audit(userId, "LOGOUT_ALL_DEVICES", "SUCCESS", "Revoked " + active.size() + " active sessions", clientIp(httpRequest), now);
    }

    @Transactional
    public void forgotPassword(String rawEmail, HttpServletRequest httpRequest) {
        String email = rawEmail.trim().toLowerCase(Locale.ROOT);
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            Instant now = Instant.now();
            String rawReset = TokenHashSupport.generateOpaqueToken();
            passwordResetTokenRepository.save(new PasswordResetTokenEntity(
                    UUID.randomUUID(),
                    user.getId(),
                    TokenHashSupport.sha256Hex(rawReset),
                    now.plusSeconds(3600),
                    now
            ));
            emailService.sendPasswordResetEmail(user.getEmail(), user.getFirstName(), rawReset);
            audit(user.getId(), "PASSWORD_RESET_REQUESTED", "SUCCESS", "Password reset email sent", clientIp(httpRequest), now);
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req, HttpServletRequest httpRequest) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Password confirmation does not match");
        }
        Instant now = Instant.now();
        PasswordResetTokenEntity token = passwordResetTokenRepository.findByTokenHash(TokenHashSupport.sha256Hex(req.token()))
                .orElseThrow(() -> new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.TOKEN_INVALID, "Invalid or expired reset token"));
        if (!token.isValid(now)) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.TOKEN_EXPIRED, "Password reset token has expired or already been used");
        }
        UserEntity user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Account not found"));
        token.markUsed(now);
        user.updatePassword(passwordEncoder.encode(req.newPassword()), now);
        passwordResetTokenRepository.save(token);
        userRepository.save(user);

        List<RefreshTokenEntity> active = refreshTokenRepository.findByUserIdAndRevokedAtIsNullOrderByCreatedAtDesc(user.getId());
        for (RefreshTokenEntity rt : active) {
            rt.revoke(null, now);
        }
        refreshTokenRepository.saveAll(active);
        audit(user.getId(), "PASSWORD_RESET_COMPLETED", "SUCCESS", "Password reset via token", clientIp(httpRequest), now);
    }

    @Transactional
    public void changePassword(UUID userId, ChangePasswordRequest req, HttpServletRequest httpRequest) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new AuthDomainException(HttpStatus.BAD_REQUEST, ErrorCode.VALIDATION_ERROR, "Password confirmation does not match");
        }
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Current password is incorrect");
        }
        Instant now = Instant.now();
        user.updatePassword(passwordEncoder.encode(req.newPassword()), now);
        userRepository.save(user);
        audit(userId, "PASSWORD_CHANGED", "SUCCESS", "Password changed by user", clientIp(httpRequest), now);
    }

    @Transactional(readOnly = true)
    public void verifyCurrentPassword(UUID userId, String password) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "User not found"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new AuthDomainException(HttpStatus.UNAUTHORIZED, ErrorCode.INVALID_CREDENTIALS, "Password verification failed");
        }
    }

    @Transactional(readOnly = true)
    public List<ActiveSessionDto> getActiveSessions(UUID userId, HttpServletRequest httpRequest) {
        String currentHash = cookieSupport.getCookieValue(httpRequest, CookieSupport.REFRESH_COOKIE_NAME)
                .map(TokenHashSupport::sha256Hex)
                .orElse("");
        Instant now = Instant.now();
        return refreshTokenRepository.findByUserIdAndRevokedAtIsNullAndExpiresAtAfterOrderByCreatedAtDesc(userId, now)
                .stream()
                .map(t -> new ActiveSessionDto(
                        t.getId(),
                        t.getDeviceInfo(),
                        t.getIpAddress(),
                        t.getCreatedAt(),
                        t.getExpiresAt(),
                        t.getTokenHash().equals(currentHash)
                ))
                .toList();
    }

    @Transactional
    public void revokeSession(UUID userId, UUID sessionId, HttpServletRequest httpRequest) {
        RefreshTokenEntity token = refreshTokenRepository.findById(sessionId)
                .orElseThrow(() -> new AuthDomainException(HttpStatus.NOT_FOUND, ErrorCode.RESOURCE_NOT_FOUND, "Session not found"));
        if (!token.getUserId().equals(userId)) {
            throw new AuthDomainException(HttpStatus.FORBIDDEN, ErrorCode.FORBIDDEN, "Cannot revoke another user's session");
        }
        Instant now = Instant.now();
        token.revoke(null, now);
        refreshTokenRepository.save(token);
        audit(userId, "SESSION_REVOKED", "SUCCESS", "Revoked session " + sessionId, clientIp(httpRequest), now);
    }

    @Transactional(readOnly = true)
    public List<LoginHistoryDto> getLoginHistory(UUID userId) {
        return loginHistoryRepository.findTop30ByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(h -> new LoginHistoryDto(h.getId(), h.getEmailAttempted(), h.isSuccess(), h.getFailureReason(), h.getIpAddress(), h.getUserAgent(), h.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AuthAuditLogEntity> getUserAuditLogs(UUID userId) {
        return auditLogRepository.findTop100ByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<AuthAuditLogEntity> getAllAuditLogs() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDesc();
    }

    public UserSummaryDto toSummary(UserEntity user) {
        return new UserSummaryDto(
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getRole().name(),
                user.isEmailVerified(),
                user.getKycStatus().name(),
                user.getPhotoDataUrl()
        );
    }

    private void audit(UUID userId, String action, String outcome, String details, String ip, Instant now) {
        String corrId = MDC.get(CorrelationIdConstants.MDC_KEY);
        auditLogRepository.save(new AuthAuditLogEntity(UUID.randomUUID(), userId, action, outcome, details, ip, corrId, now));
    }

    private String clientIp(HttpServletRequest req) {
        if (req == null) return "unknown";
        String fwd = req.getHeader("X-Forwarded-For");
        if (fwd != null && !fwd.isBlank()) {
            return fwd.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }

    private String userAgent(HttpServletRequest req) {
        if (req == null) return "unknown";
        String ua = req.getHeader("User-Agent");
        if (ua == null) return "unknown";
        return ua.length() > 250 ? ua.substring(0, 250) : ua;
    }
}
