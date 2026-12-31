package com.novabank.auth.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;

@Component
public class CookieSupport {

    public static final String REFRESH_COOKIE_NAME = "novabank_refresh";
    public static final String SESSION_HINT_COOKIE_NAME = "novabank_has_session";
    public static final String CSRF_COOKIE_NAME = "XSRF-TOKEN";
    public static final String CSRF_HEADER_NAME = "X-XSRF-TOKEN";

    private final boolean secure;
    private final String sameSite;
    private final long refreshTtlSeconds;

    public CookieSupport(
            @Value("${novabank.auth.cookie-secure:false}") boolean secure,
            @Value("${novabank.auth.cookie-same-site:Lax}") String sameSite,
            @Value("${novabank.auth.refresh-token-ttl-seconds:604800}") long refreshTtlSeconds
    ) {
        this.secure = secure;
        this.sameSite = sameSite;
        this.refreshTtlSeconds = refreshTtlSeconds;
    }

    public void setRefreshCookie(HttpServletResponse response, String rawToken) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, rawToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path("/api/v1/auth")
                .maxAge(Duration.ofSeconds(refreshTtlSeconds))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        ResponseCookie hintCookie = ResponseCookie.from(SESSION_HINT_COOKIE_NAME, "1")
                .httpOnly(false)
                .secure(secure)
                .sameSite(sameSite)
                .path("/")
                .maxAge(Duration.ofSeconds(refreshTtlSeconds))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, hintCookie.toString());
    }

    public void clearRefreshCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path("/api/v1/auth")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        ResponseCookie hintCookie = ResponseCookie.from(SESSION_HINT_COOKIE_NAME, "")
                .httpOnly(false)
                .secure(secure)
                .sameSite(sameSite)
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, hintCookie.toString());
    }

    public String issueCsrfCookie(HttpServletResponse response) {
        String token = TokenHashSupport.generateOpaqueToken();
        ResponseCookie cookie = ResponseCookie.from(CSRF_COOKIE_NAME, token)
                .httpOnly(false)
                .secure(secure)
                .sameSite(sameSite)
                .path("/")
                .maxAge(Duration.ofSeconds(refreshTtlSeconds))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
        return token;
    }

    public Optional<String> getCookieValue(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return Optional.empty();
        }
        return Arrays.stream(cookies)
                .filter(c -> name.equals(c.getName()))
                .map(Cookie::getValue)
                .filter(v -> v != null && !v.isBlank())
                .findFirst();
    }

    public boolean validateCsrf(HttpServletRequest request) {
        Optional<String> cookieToken = getCookieValue(request, CSRF_COOKIE_NAME);
        String headerToken = request.getHeader(CSRF_HEADER_NAME);
        return cookieToken.isPresent()
                && headerToken != null
                && !headerToken.isBlank()
                && constantTimeEquals(cookieToken.get(), headerToken);
    }

    private boolean constantTimeEquals(String a, String b) {
        if (a.length() != b.length()) {
            return false;
        }
        int diff = 0;
        for (int i = 0; i < a.length(); i++) {
            diff |= a.charAt(i) ^ b.charAt(i);
        }
        return diff == 0;
    }
}
