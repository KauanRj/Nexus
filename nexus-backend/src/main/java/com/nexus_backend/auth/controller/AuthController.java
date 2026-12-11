
package com.nexus_backend.auth.controller;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.dto.TokenResponse;
import com.nexus_backend.auth.exception.InvalidRefreshTokenException;
import com.nexus_backend.auth.service.AuthService;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final String REFRESH_COOKIE = "nexus_refresh";

    private final AuthService authService;

    @Value("${nexus.security.cookie-secure}")
    private boolean cookieSecure;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/csrf")
    public ResponseEntity<Map<String, String>> csrf(CsrfToken csrfToken) {

        return ResponseEntity.ok(
                Map.of(
                        "token", csrfToken.getToken(),
                        "headerName", csrfToken.getHeaderName()
                )
        );
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {

        AuthService.AuthResult resultado = authService.login(request);

        adicionarCookieRefresh(response, resultado.refreshToken());

        return ResponseEntity.ok(resultado.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(
            @CookieValue(
                    name = REFRESH_COOKIE,
                    required = false
            ) String refreshToken,
            HttpServletResponse response
    ) {
        
        if (refreshToken == null || refreshToken.isBlank()) {
            removerCookieRefresh(response);

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }

        try {
            AuthService.AuthResult resultado =
                    authService.renovarTokens(refreshToken);

            adicionarCookieRefresh(response, resultado.refreshToken());

            return ResponseEntity.ok(resultado.response());

        } catch (InvalidRefreshTokenException exception) {

            removerCookieRefresh(response);

            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .build();
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(
                    name = REFRESH_COOKIE,
                    required = false
            ) String refreshToken,
            HttpServletResponse response
    ) {

        if (refreshToken != null && !refreshToken.isBlank()) {
            authService.logout(refreshToken);
        }

        removerCookieRefresh(response);

        return ResponseEntity.noContent().build();
    }

    private void adicionarCookieRefresh(
            HttpServletResponse response,
            String token
    ) {

        ResponseCookie cookie = ResponseCookie
                .from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(Duration.ofDays(30))
                .build();

        response.addHeader(
                HttpHeaders.SET_COOKIE,
                cookie.toString()
        );
    }

    private void removerCookieRefresh(
            HttpServletResponse response
    ) {

        ResponseCookie cookie = ResponseCookie
                .from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(Duration.ZERO)
                .build();

        response.addHeader(
                HttpHeaders.SET_COOKIE,
                cookie.toString()
        );
    }
}
