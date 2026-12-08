
package com.nexus_backend.auth.service;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.dto.TokenResponse;
import com.nexus_backend.auth.model.RefreshToken;
import com.nexus_backend.auth.repository.RefreshTokenRepository;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import io.jsonwebtoken.io.Decoders;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
public class AuthService {

    private static final long REFRESH_EXPIRATION_DAYS = 30;

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenRepository refreshTokenRepository;
    private final UsuarioRepository usuarioRepository;
    private final long accessExpirationMs;

    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            RefreshTokenRepository refreshTokenRepository,
            UsuarioRepository usuarioRepository,
            @Value("${nexus.jwt.access-expiration}") long accessExpirationMs
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenRepository = refreshTokenRepository;
        this.usuarioRepository = usuarioRepository;
        this.accessExpirationMs = accessExpirationMs;
    }

    @Transactional
    public AuthResult login(LoginRequest request) {

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.email(),
                        request.senha()
                )
        );

        Usuario usuario = usuarioRepository
                .findByEmailIgnoreCase(request.email())
                .orElseThrow(() ->
                        new IllegalArgumentException("Usuário não encontrado.")
                );

        String accessToken = jwtService.gerarToken(usuario.getEmail());
        String refreshToken = criarRefreshToken(usuario);

        TokenResponse response = criarResposta(accessToken);

        return new AuthResult(response, refreshToken);
    }

    @Transactional
    public AuthResult renovarTokens(String refreshTokenOriginal) {

        if (refreshTokenOriginal == null || refreshTokenOriginal.isBlank()) {
            throw new IllegalArgumentException("Refresh Token inválido.");
        }

        String tokenHash = gerarHash(refreshTokenOriginal);

        RefreshToken tokenSalvo = refreshTokenRepository
                .findByTokenComBloqueio(tokenHash)
                .orElseThrow(() ->
                        new IllegalArgumentException("Refresh Token inválido.")
                );

        if (Boolean.TRUE.equals(tokenSalvo.getRevogado())) {
            throw new IllegalArgumentException("Refresh Token revogado.");
        }

        if (!tokenSalvo.getExpiraEm().isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Refresh Token expirado.");
        }

        Usuario usuario = tokenSalvo.getUsuario();

        if (!Boolean.TRUE.equals(usuario.getAtivo())) {
            throw new IllegalArgumentException("Conta desativada.");
        }

        tokenSalvo.setRevogado(true);

        refreshTokenRepository.save(tokenSalvo);

        String novoAccessToken = jwtService.gerarToken(usuario.getEmail());
        String novoRefreshToken = criarRefreshToken(usuario);

        TokenResponse response = criarResposta(novoAccessToken);

        return new AuthResult(response, novoRefreshToken);
    }

    @Transactional
    public void logout(String refreshTokenOriginal) {

        if (refreshTokenOriginal == null || refreshTokenOriginal.isBlank()) {
            return;
        }

        String tokenHash = gerarHash(refreshTokenOriginal);

        refreshTokenRepository.findByToken(tokenHash)
                .ifPresent(token -> token.setRevogado(true));
    }

    private String criarRefreshToken(Usuario usuario) {

        byte[] bytes = new byte[64];
        secureRandom.nextBytes(bytes);

        String tokenOriginal = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        RefreshToken refreshToken = new RefreshToken();

        refreshToken.setToken(gerarHash(tokenOriginal));
        refreshToken.setUsuario(usuario);
        refreshToken.setExpiraEm(
                LocalDateTime.now().plusDays(REFRESH_EXPIRATION_DAYS)
        );
        refreshToken.setRevogado(false);

        refreshTokenRepository.save(refreshToken);

        return tokenOriginal;
    }

    private TokenResponse criarResposta(String accessToken) {

        return new TokenResponse(
                accessToken,
                "Bearer",
                accessExpirationMs / 1000
        );
    }

    private String gerarHash(String token) {

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (Exception e) {
            throw new IllegalStateException(
                    "Erro ao gerar hash do Refresh Token.",
                    e
            );
        }
    }

    public record AuthResult(
            TokenResponse response,
            String refreshToken
    ) {
    }
}
