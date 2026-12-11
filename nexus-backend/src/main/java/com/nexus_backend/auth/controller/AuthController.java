
package com.nexus_backend.auth.controller;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.dto.CsrfTokenResponse;
import com.nexus_backend.auth.dto.TokenResponse;
import com.nexus_backend.auth.exception.InvalidRefreshTokenException;
import com.nexus_backend.auth.service.AuthService;
import com.nexus_backend.shared.exception.ApiErrorDocument;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.Parameters;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticação", description = "Login, renovação de sessão, logout e CSRF.")
public class AuthController {

    private static final String REFRESH_COOKIE = "nexus_refresh";

    private final AuthService authService;

    @Value("${nexus.security.cookie-secure}")
    private boolean cookieSecure;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @GetMapping("/csrf")
    @Operation(summary = "Obter token CSRF")
    @ApiResponse(responseCode = "200", description = "Token CSRF e nome do header correspondente.",
            content = @Content(mediaType = "application/json", schema = @Schema(implementation = CsrfTokenResponse.class)))
    public ResponseEntity<CsrfTokenResponse> csrf(CsrfToken csrfToken) {

        return ResponseEntity.ok(new CsrfTokenResponse(csrfToken.getToken(), csrfToken.getHeaderName()));
    }

    @PostMapping("/login")
    @Operation(summary = "Iniciar sessão", description = "Recebe email e senha; retorna o token de acesso e grava o refresh token em cookie HttpOnly.")
    @Parameters(@Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
            description = "Token obtido em GET /api/v1/auth/csrf."))
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Sessão iniciada.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = TokenResponse.class))),
            @ApiResponse(responseCode = "400", description = "Corpo ou campos inválidos.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "401", description = "Credenciais inválidas.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class))),
            @ApiResponse(responseCode = "429", description = "Limite temporário de tentativas atingido.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
    public ResponseEntity<TokenResponse> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletResponse response
    ) {

        AuthService.AuthResult resultado = authService.login(request);

        adicionarCookieRefresh(response, resultado.refreshToken());

        return ResponseEntity.ok(resultado.response());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renovar sessão", description = "Usa o cookie nexus_refresh e rotaciona o refresh token.")
    @Parameters({
            @Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
                    description = "Token obtido em GET /api/v1/auth/csrf."),
            @Parameter(name = "nexus_refresh", in = ParameterIn.COOKIE,
                    description = "Cookie HttpOnly emitido por login ou refresh.")
    })
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Tokens renovados.",
                    content = @Content(mediaType = "application/json", schema = @Schema(implementation = TokenResponse.class))),
            @ApiResponse(responseCode = "401", description = "Refresh token ausente ou inválido; resposta sem corpo e cookie removido."),
            @ApiResponse(responseCode = "429", description = "Limite temporário de renovações atingido.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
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
    @Operation(summary = "Encerrar sessão", description = "Revoga o refresh token quando presente e remove o cookie.")
    @Parameters({
            @Parameter(name = "X-CSRF-TOKEN", in = ParameterIn.HEADER, required = true,
                    description = "Token obtido em GET /api/v1/auth/csrf."),
            @Parameter(name = "nexus_refresh", in = ParameterIn.COOKIE,
                    description = "Cookie HttpOnly da sessão atual.")
    })
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Sessão encerrada; resposta sem corpo."),
            @ApiResponse(responseCode = "403", description = "Token CSRF ausente ou inválido.",
                    content = @Content(mediaType = "application/problem+json", schema = @Schema(implementation = ApiErrorDocument.class)))
    })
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
