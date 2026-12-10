package com.nexus_backend.auth.controller;

import com.nexus_backend.auth.service.AuthService;
import com.nexus_backend.auth.service.CustomUserDetailsService;
import com.nexus_backend.auth.service.JwtAuthenticationFilter;
import com.nexus_backend.auth.service.JwtService;
import com.nexus_backend.shared.exception.GlobalExceptionHandler;
import com.nexus_backend.shared.security.SecurityConfig;
import com.nexus_backend.shared.config.PasswordConfig;
import com.nexus_backend.user.controller.UsuarioController;
import com.nexus_backend.user.dto.UsuarioAtualizacaoRequest;
import com.nexus_backend.user.dto.UsuarioCadastroRequest;
import com.nexus_backend.user.dto.UsuarioResponse;
import com.nexus_backend.user.service.UsuarioService;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.allOf;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {AuthController.class, UsuarioController.class})
@AutoConfigureMockMvc(addFilters = true)
@Import({SecurityConfig.class, PasswordConfig.class, GlobalExceptionHandler.class, AuthAndUserHttpSecurityTest.JwtTestConfiguration.class})
@TestPropertySource(properties = {
        "nexus.security.cors.allowed-origins=https://app.nexus.test",
        "nexus.security.cookie-secure=true"
})
class AuthAndUserHttpSecurityTest {

    private static final String SECRET = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";
    private static final String EMAIL = "ana@nexus.test";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;
    @MockitoBean
    private UsuarioService usuarioService;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        when(userDetailsService.loadUserByUsername(EMAIL)).thenReturn(
                User.withUsername(EMAIL).password("encoded").roles("USER").build());
    }

    @Test
    void loginHttpDeveRetornarTokenERefreshCookieComAtributosSeguros() throws Exception {
        when(authService.login(any())).thenReturn(new AuthService.AuthResult(
                new com.nexus_backend.auth.dto.TokenResponse("access", "Bearer", 900), "refresh-login"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ana@nexus.test\",\"senha\":\"senha-segura\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access"))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(
                        containsString("nexus_refresh=refresh-login"),
                        containsString("HttpOnly"), containsString("Secure"),
                        containsString("SameSite=Lax"), containsString("Path=/api/v1/auth"),
                        containsString("Max-Age=2592000"))));
    }

    @Test
    void loginHttpDeveRejeitarCsrfAusenteAntesDeChamarServico() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"ana@nexus.test\",\"senha\":\"senha-segura\"}"))
                .andExpect(status().isForbidden());

        verifyNoInteractions(authService);
    }

    @Test
    void endpointCsrfDevePublicarTokenEHeaderEsperado() throws Exception {
        mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.headerName").value("X-CSRF-TOKEN"));
    }

    @Test
    void loginHttpDeveRetornarBadRequestParaDadosInvalidos() throws Exception {
        mockMvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"email-invalido\",\"senha\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        verifyNoInteractions(authService);
    }

    @Test
    void refreshHttpDeveRotacionarTokensEAtualizarCookie() throws Exception {
        when(authService.renovarTokens("refresh-atual")).thenReturn(new AuthService.AuthResult(
                new com.nexus_backend.auth.dto.TokenResponse("access-novo", "Bearer", 900), "refresh-novo"));

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .with(csrf())
                        .cookie(new jakarta.servlet.http.Cookie("nexus_refresh", "refresh-atual")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("access-novo"))
                .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(
                        containsString("nexus_refresh=refresh-novo"), containsString("HttpOnly"), containsString("Secure"))));
    }

    @Test
    void refreshHttpSemCookieDeveRetornarUnauthorizedELimparCookie() throws Exception {
        mockMvc.perform(post("/api/v1/auth/refresh").with(csrf()))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(
                        containsString("nexus_refresh="), containsString("Max-Age=0"), containsString("Secure"))));

        verifyNoInteractions(authService);
    }

    @Test
    void refreshHttpComRefreshInvalidoDeveRetornarUnauthorizedELimparCookie() throws Exception {
        when(authService.renovarTokens("refresh-invalido")).thenThrow(new IllegalArgumentException("Refresh Token inválido."));

        mockMvc.perform(post("/api/v1/auth/refresh")
                        .with(csrf())
                        .cookie(new jakarta.servlet.http.Cookie("nexus_refresh", "refresh-invalido")))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(
                        containsString("nexus_refresh="), containsString("Max-Age=0"))));
    }

    @Test
    void logoutHttpDeveRevogarSessaoERemoverCookie() throws Exception {
        mockMvc.perform(post("/api/v1/auth/logout")
                        .with(csrf())
                        .cookie(new jakarta.servlet.http.Cookie("nexus_refresh", "refresh-logout")))
                .andExpect(status().isNoContent())
                .andExpect(header().string(HttpHeaders.SET_COOKIE, allOf(
                        containsString("nexus_refresh="), containsString("Max-Age=0"),
                        containsString("HttpOnly"), containsString("Secure"), containsString("Path=/api/v1/auth"))));

        verify(authService).logout("refresh-logout");
    }

    @Test
    void cadastroInicialHttpDeveRetornarCreated() throws Exception {
        UsuarioResponse response = usuarioResponse();
        when(usuarioService.cadastrar(any(UsuarioCadastroRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/users/setup")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nome\":\"Ana\",\"email\":\"ana@nexus.test\",\"senha\":\"senha-segura\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value(EMAIL));
    }

    @Test
    void perfilDeveExigirAutenticacaoETokenValidoDevePermitirConsulta() throws Exception {
        when(usuarioService.buscarMeuPerfil(EMAIL)).thenReturn(usuarioResponse());
        mockMvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());

        String validToken = jwtService.gerarToken(EMAIL);
        assertTrue(jwtService.validarToken(validToken));
        mockMvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, bearer(validToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(EMAIL));
        verify(userDetailsService).loadUserByUsername(EMAIL);
    }

    @Test
    void perfilDeveRejeitarTokensInvalidosEExpirados() throws Exception {
        String expired = tokenExpirado();

        mockMvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, bearer("token-invalido")))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, bearer(expired)))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(usuarioService);
    }

    @Test
    void atualizacaoDePerfilHttpDeveUsarPrincipalAutenticadoEExigirCsrf() throws Exception {
        UsuarioAtualizacaoRequest request = new UsuarioAtualizacaoRequest("Ana Nova", EMAIL, null);
        when(usuarioService.atualizarMeuPerfil(EMAIL, request)).thenReturn(usuarioResponse());
        String jwt = bearer(jwtService.gerarToken(EMAIL));
        String body = "{\"nome\":\"Ana Nova\",\"email\":\"ana@nexus.test\",\"fotoPerfil\":null}";

        mockMvc.perform(put("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, jwt)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/users/me").with(csrf()).header(HttpHeaders.AUTHORIZATION, jwt)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        verify(usuarioService).atualizarMeuPerfil(EMAIL, request);
    }

    @Test
    void exclusaoDePerfilHttpDeveRetornarNoContentEExigirCsrf() throws Exception {
        String jwt = bearer(jwtService.gerarToken(EMAIL));

        mockMvc.perform(delete("/api/v1/users/me").header(HttpHeaders.AUTHORIZATION, jwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/users/me").with(csrf()).header(HttpHeaders.AUTHORIZATION, jwt))
                .andExpect(status().isNoContent());
        verify(usuarioService).desativarMinhaConta(EMAIL);
    }

    @Test
    void corsDevePermitirOrigemConfiguradaERejeitarOrigemDesconhecida() throws Exception {
        mockMvc.perform(options("/api/v1/users/me")
                        .header(HttpHeaders.ORIGIN, "https://app.nexus.test")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "X-CSRF-TOKEN"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "https://app.nexus.test"))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS, containsString("X-CSRF-TOKEN")));

        mockMvc.perform(options("/api/v1/users/me")
                        .header(HttpHeaders.ORIGIN, "https://evil.test")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    private String tokenExpirado() {
        SecretKey key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(SECRET));
        Instant past = Instant.now().minusSeconds(120);
        return Jwts.builder().subject(EMAIL).issuedAt(Date.from(past.minusSeconds(60)))
                .expiration(Date.from(past)).signWith(key, Jwts.SIG.HS256).compact();
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static UsuarioResponse usuarioResponse() {
        return new UsuarioResponse(UUID.randomUUID(), "Ana", EMAIL, null, true,
                LocalDateTime.now().minusDays(2), LocalDateTime.now());
    }

    @TestConfiguration
    @EnableWebSecurity
    static class JwtTestConfiguration {
        @Bean
        JwtService jwtService() {
            return new JwtService(SECRET, 60_000L);
        }

        @Bean
        JwtAuthenticationFilter jwtAuthenticationFilter(JwtService jwtService, CustomUserDetailsService userDetailsService) {
            return new JwtAuthenticationFilter(jwtService, userDetailsService);
        }

    }
}
