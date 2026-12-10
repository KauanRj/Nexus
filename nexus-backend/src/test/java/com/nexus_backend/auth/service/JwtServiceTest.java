package com.nexus_backend.auth.service;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = Base64.getEncoder().encodeToString(
            "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));

    @Test
    void deveGerarTokenAssinadoValidoEExtrairEmail() {
        JwtService jwtService = new JwtService(SECRET, 60_000L);

        String token = jwtService.gerarToken("pessoa@nexus.test");

        assertTrue(jwtService.validarToken(token));
        assertEquals("pessoa@nexus.test", jwtService.extrairEmail(token));
    }

    @Test
    void deveRejeitarTokenComAssinaturaAlterada() {
        JwtService jwtService = new JwtService(SECRET, 60_000L);
        String token = jwtService.gerarToken("pessoa@nexus.test");

        assertFalse(jwtService.validarToken(token + "alterado"));
    }

    @Test
    void deveRejeitarTokenMalformado() {
        JwtService jwtService = new JwtService(SECRET, 60_000L);

        assertFalse(jwtService.validarToken("isto-nao-e-um-jwt"));
    }

    @Test
    void deveRejeitarTokenExpirado() {
        JwtService jwtService = new JwtService(SECRET, -1_000L);
        String expiredToken = jwtService.gerarToken("pessoa@nexus.test");

        assertFalse(jwtService.validarToken(expiredToken));
    }
}
