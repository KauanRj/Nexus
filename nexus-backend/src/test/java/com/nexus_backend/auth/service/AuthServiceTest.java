package com.nexus_backend.auth.service;

import com.nexus_backend.auth.dto.LoginRequest;
import com.nexus_backend.auth.model.RefreshToken;
import com.nexus_backend.auth.exception.InvalidRefreshTokenException;
import com.nexus_backend.auth.repository.RefreshTokenRepository;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    private static final long ACCESS_EXPIRATION_MS = 900_000L;
    private static final String EMAIL = "pessoa@nexus.test";
    private static final String PASSWORD = "senha-segura";

    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private JwtService jwtService;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private UsuarioRepository usuarioRepository;

    private AuthService authService;

    private Usuario usuario;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                authenticationManager,
                jwtService,
                refreshTokenRepository,
                ACCESS_EXPIRATION_MS
        );
        usuario = new Usuario();
        usuario.setEmail(EMAIL);
        usuario.setSenha("encoded-password");
        usuario.setAtivo(true);
    }

    @Test
    void loginComCredenciaisValidasDeveEmitirTokensECriarRefreshToken() {
        AuthenticatedUsuarioDetails principal = new AuthenticatedUsuarioDetails(usuario);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(UsernamePasswordAuthenticationToken.authenticated(
                        principal, null, principal.getAuthorities()));
        when(jwtService.gerarToken(EMAIL)).thenReturn("access-token");

        AuthService.AuthResult result = authService.login(new LoginRequest(EMAIL, PASSWORD));

        assertEquals("access-token", result.response().accessToken());
        assertEquals("Bearer", result.response().tokenType());
        assertEquals(ACCESS_EXPIRATION_MS / 1000, result.response().expiresIn());
        assertNotNull(result.refreshToken());
        assertFalse(result.refreshToken().isBlank());
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
        verifyNoInteractions(usuarioRepository);

        ArgumentCaptor<RefreshToken> tokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(tokenCaptor.capture());
        RefreshToken savedToken = tokenCaptor.getValue();
        assertEquals(usuario, savedToken.getUsuario());
        assertFalse(savedToken.getRevogado());
        assertEquals(hash(result.refreshToken()), savedToken.getToken());
        assertTrue(savedToken.getExpiraEm().isAfter(LocalDateTime.now().plusDays(29)));
        assertTrue(savedToken.getExpiraEm().isBefore(LocalDateTime.now().plusDays(31)));
    }

    @Test
    void loginComCredenciaisInvalidasDevePropagarErroESemConsultarUsuario() {
        doThrow(new BadCredentialsException("Credenciais inválidas"))
                .when(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));

        assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest(EMAIL, "incorreta")));

        verifyNoInteractions(usuarioRepository, refreshTokenRepository, jwtService);
    }

    @Test
    void loginComPrincipalInesperadoDeveFalharSemCriarRefreshToken() {
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(UsernamePasswordAuthenticationToken.authenticated(EMAIL, null, List.of()));

        assertThrows(BadCredentialsException.class,
                () -> authService.login(new LoginRequest(EMAIL, PASSWORD)));
        verifyNoInteractions(usuarioRepository);
        verifyNoInteractions(refreshTokenRepository, jwtService);
    }

    @Test
    void renovarTokenValidoDeveRevogarAnteriorECriarNovoRefreshToken() {
        String original = "refresh-original";
        RefreshToken saved = refreshToken(original, usuario, LocalDateTime.now().plusDays(1), false);
        when(refreshTokenRepository.findByTokenComBloqueio(hash(original))).thenReturn(Optional.of(saved));
        when(jwtService.gerarToken(EMAIL)).thenReturn("new-access-token");

        AuthService.AuthResult result = authService.renovarTokens(original);

        assertTrue(saved.getRevogado());
        assertEquals("new-access-token", result.response().accessToken());
        assertNotEquals(original, result.refreshToken());
        verify(refreshTokenRepository).save(saved);
        ArgumentCaptor<RefreshToken> newTokenCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, times(2)).save(newTokenCaptor.capture());
        RefreshToken created = newTokenCaptor.getAllValues().get(1);
        assertEquals(usuario, created.getUsuario());
        assertFalse(created.getRevogado());
        assertEquals(hash(result.refreshToken()), created.getToken());
    }

    @Test
    void renovarTokenDesconhecidoDeveFalhar() {
        when(refreshTokenRepository.findByTokenComBloqueio(hash("desconhecido"))).thenReturn(Optional.empty());

        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens("desconhecido"));

        verify(refreshTokenRepository, never()).save(any());
        verifyNoInteractions(jwtService);
    }

    @Test
    void renovarTokenJaRevogadoDeveFalharSemEmitirTokens() {
        RefreshToken saved = refreshToken("revogado", usuario, LocalDateTime.now().plusDays(1), true);
        when(refreshTokenRepository.findByTokenComBloqueio(hash("revogado"))).thenReturn(Optional.of(saved));

        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens("revogado"));

        verify(refreshTokenRepository, never()).save(any());
        verifyNoInteractions(jwtService);
    }

    @Test
    void renovarTokenExpiradoDeveFalharSemEmitirTokens() {
        RefreshToken saved = refreshToken("expirado", usuario, LocalDateTime.now().minusSeconds(1), false);
        when(refreshTokenRepository.findByTokenComBloqueio(hash("expirado"))).thenReturn(Optional.of(saved));

        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens("expirado"));

        verify(refreshTokenRepository, never()).save(any());
        verifyNoInteractions(jwtService);
    }

    @Test
    void renovarTokenDeUsuarioInativoDeveFalharSemRevogarToken() {
        usuario.setAtivo(false);
        RefreshToken saved = refreshToken("inativo", usuario, LocalDateTime.now().plusDays(1), false);
        when(refreshTokenRepository.findByTokenComBloqueio(hash("inativo"))).thenReturn(Optional.of(saved));

        InvalidRefreshTokenException exception = assertThrows(InvalidRefreshTokenException.class,
                () -> authService.renovarTokens("inativo"));

        assertEquals("A sessão expirou. Entre novamente.", exception.getMessage());
        assertFalse(saved.getRevogado());
        verify(refreshTokenRepository, never()).save(any());
        verifyNoInteractions(jwtService);
    }

    @Test
    void renovarTokenNuloOuEmBrancoDeveFalharAntesDeAcessarRepositorio() {
        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens(null));
        assertThrows(InvalidRefreshTokenException.class, () -> authService.renovarTokens("  "));

        verifyNoInteractions(refreshTokenRepository, jwtService);
    }

    @Test
    void logoutDeveRevogarRefreshTokenEncontrado() {
        RefreshToken saved = refreshToken("para-logout", usuario, LocalDateTime.now().plusDays(1), false);
        when(refreshTokenRepository.findByToken(hash("para-logout"))).thenReturn(Optional.of(saved));

        authService.logout("para-logout");

        assertTrue(saved.getRevogado());
        verify(refreshTokenRepository).findByToken(hash("para-logout"));
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void logoutSemTokenOuComTokenDesconhecidoDeveSerInofensivo() {
        authService.logout(null);
        authService.logout(" ");
        when(refreshTokenRepository.findByToken(hash("desconhecido"))).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> authService.logout("desconhecido"));

        verify(refreshTokenRepository).findByToken(hash("desconhecido"));
        verify(refreshTokenRepository, never()).save(any());
    }

    private static RefreshToken refreshToken(String original, Usuario usuario, LocalDateTime expiration, boolean revoked) {
        RefreshToken token = new RefreshToken();
        token.setToken(hash(original));
        token.setUsuario(usuario);
        token.setExpiraEm(expiration);
        token.setRevogado(revoked);
        return token;
    }

    private static String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(digest);
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }
}
