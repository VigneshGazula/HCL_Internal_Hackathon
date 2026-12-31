package com.novabank.auth.service;

import com.novabank.auth.domain.EmailVerificationTokenEntity;
import com.novabank.auth.domain.RefreshTokenEntity;
import com.novabank.auth.domain.Role;
import com.novabank.auth.domain.UserEntity;
import com.novabank.auth.dto.AuthTokenResponse;
import com.novabank.auth.dto.LoginRequest;
import com.novabank.auth.dto.SignupRequest;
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
import com.novabank.auth.security.RsaKeyProvider;
import com.novabank.auth.security.TokenHashSupport;
import com.novabank.shared.error.ErrorCode;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private EmailVerificationTokenRepository verificationTokenRepository;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private NotificationPreferenceRepository notificationPreferenceRepository;
    @Mock
    private LoginHistoryRepository loginHistoryRepository;
    @Mock
    private AuthAuditLogRepository auditLogRepository;
    @Mock
    private EmailService emailService;

    private PasswordEncoder passwordEncoder;
    private CookieSupport cookieSupport;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        RsaKeyProvider keyProvider = new RsaKeyProvider("", "");
        JwtService jwtService = new JwtService(keyProvider, "https://auth.novabank.local", 900);
        cookieSupport = new CookieSupport(false, "Lax", 604800);
        authService = new AuthService(
                userRepository,
                refreshTokenRepository,
                verificationTokenRepository,
                passwordResetTokenRepository,
                notificationPreferenceRepository,
                loginHistoryRepository,
                auditLogRepository,
                passwordEncoder,
                jwtService,
                cookieSupport,
                emailService,
                604800,
                5,
                15
        );
    }

    @Test
    void signupRejectsUnder18AndDuplicateEmail() {
        SignupRequest underAge = new SignupRequest(
                "Alice", "Smith", "alice@example.com", "+14155552671",
                LocalDate.now().minusYears(17), "Passw0rd!1", "Passw0rd!1"
        );
        assertThatThrownBy(() -> authService.signup(underAge, new MockHttpServletRequest()))
                .isInstanceOf(AuthDomainException.class)
                .hasMessageContaining("18 years");

        SignupRequest valid = new SignupRequest(
                "Alice", "Smith", "Alice@Example.com", "+14155552671",
                LocalDate.of(1995, 5, 10), "Passw0rd!1", "Passw0rd!1"
        );
        when(userRepository.existsByEmailIgnoreCase("alice@example.com")).thenReturn(true);
        assertThatThrownBy(() -> authService.signup(valid, new MockHttpServletRequest()))
                .isInstanceOf(AuthDomainException.class)
                .extracting("code").isEqualTo(ErrorCode.EMAIL_ALREADY_EXISTS);
    }

    @Test
    void loginLocksAccountAfterFiveFailedAttemptsWithGenericError() {
        UserEntity user = new UserEntity(
                UUID.randomUUID(), "bob@example.com", passwordEncoder.encode("CorrectPass1!"),
                "Bob", "Jones", "+14155552672", LocalDate.of(1990, 1, 1), Role.CUSTOMER, Instant.now()
        );
        user.markEmailVerified(Instant.now());
        when(userRepository.findByEmailIgnoreCase("bob@example.com")).thenReturn(Optional.of(user));

        for (int i = 0; i < 4; i++) {
            assertThatThrownBy(() -> authService.login(
                    new LoginRequest("bob@example.com", "WrongPass1!"),
                    new MockHttpServletRequest(),
                    new MockHttpServletResponse()))
                    .isInstanceOf(AuthDomainException.class)
                    .extracting("code").isEqualTo(ErrorCode.INVALID_CREDENTIALS);
        }

        assertThatThrownBy(() -> authService.login(
                new LoginRequest("bob@example.com", "WrongPass1!"),
                new MockHttpServletRequest(),
                new MockHttpServletResponse()))
                .isInstanceOf(AuthDomainException.class)
                .extracting("code").isEqualTo(ErrorCode.ACCOUNT_LOCKED);
    }

    @Test
    void refreshDetectsReuseAndRevokesFamily() {
        UUID userId = UUID.randomUUID();
        UUID familyId = UUID.randomUUID();
        String rawToken = "reused-token-value";
        RefreshTokenEntity revoked = new RefreshTokenEntity(
                UUID.randomUUID(), userId, familyId, TokenHashSupport.sha256Hex(rawToken),
                "Chrome", "127.0.0.1", Instant.now().plusSeconds(3600), Instant.now().minusSeconds(60)
        );
        revoked.revoke(UUID.randomUUID(), Instant.now().minusSeconds(10));

        RefreshTokenEntity activeSibling = new RefreshTokenEntity(
                UUID.randomUUID(), userId, familyId, "sibling-hash",
                "Chrome", "127.0.0.1", Instant.now().plusSeconds(3600), Instant.now()
        );

        when(refreshTokenRepository.findByTokenHash(TokenHashSupport.sha256Hex(rawToken))).thenReturn(Optional.of(revoked));
        when(refreshTokenRepository.findByFamilyIdAndRevokedAtIsNull(familyId)).thenReturn(List.of(activeSibling));

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setCookies(
                new Cookie(CookieSupport.REFRESH_COOKIE_NAME, rawToken),
                new Cookie(CookieSupport.CSRF_COOKIE_NAME, "csrf123")
        );
        req.addHeader(CookieSupport.CSRF_HEADER_NAME, "csrf123");

        assertThatThrownBy(() -> authService.refresh(req, new MockHttpServletResponse()))
                .isInstanceOf(AuthDomainException.class)
                .extracting("code").isEqualTo(ErrorCode.REFRESH_TOKEN_REUSED);

        assertThat(activeSibling.isRevoked()).isTrue();
    }

    @Test
    void loginIssuesJwtAndCookiesWithoutRequiringEmailVerification() {
        UserEntity user = new UserEntity(
                UUID.randomUUID(), "carol@example.com", passwordEncoder.encode("StrongPass1!"),
                "Carol", "White", "+14155552673", LocalDate.of(1992, 3, 15), Role.CUSTOMER, Instant.now()
        );
        when(userRepository.findByEmailIgnoreCase("carol@example.com")).thenReturn(Optional.of(user));

        MockHttpServletResponse res = new MockHttpServletResponse();
        AuthTokenResponse tokenRes = authService.login(
                new LoginRequest("carol@example.com", "StrongPass1!"),
                new MockHttpServletRequest(),
                res
        );

        assertThat(tokenRes.accessToken()).isNotBlank();
        assertThat(tokenRes.expiresInSeconds()).isEqualTo(900);
        assertThat(res.getHeaders("Set-Cookie")).anyMatch(h -> h.contains(CookieSupport.REFRESH_COOKIE_NAME));
        assertThat(res.getHeaders("Set-Cookie")).anyMatch(h -> h.contains(CookieSupport.CSRF_COOKIE_NAME));
    }

    @Test
    void verifyEmailMarksUserVerified() {
        UUID userId = UUID.randomUUID();
        UserEntity user = new UserEntity(
                userId, "dan@example.com", "hash", "Dan", "Lee", "+14155552674",
                LocalDate.of(1990, 1, 1), Role.CUSTOMER, Instant.now()
        );
        EmailVerificationTokenEntity tokenEntity = new EmailVerificationTokenEntity(
                UUID.randomUUID(), userId, TokenHashSupport.sha256Hex("verify-tok"),
                Instant.now().plusSeconds(3600), Instant.now()
        );
        when(verificationTokenRepository.findByTokenHash(TokenHashSupport.sha256Hex("verify-tok")))
                .thenReturn(Optional.of(tokenEntity));
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        authService.verifyEmail("verify-tok", new MockHttpServletRequest());

        assertThat(user.isEmailVerified()).isTrue();
        verify(userRepository).save(any(UserEntity.class));
    }
}
