package com.nexus_backend.integration;

import com.nexus_backend.auth.service.JwtService;
import com.nexus_backend.user.model.Usuario;
import com.nexus_backend.user.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlConfig;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@PostgresIntegrationTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "springdoc.api-docs.enabled=true",
        "springdoc.swagger-ui.enabled=true"
})
@Sql(
        scripts = "/cleanup-nexus-test-db.sql",
        executionPhase = Sql.ExecutionPhase.BEFORE_TEST_METHOD,
        config = @SqlConfig(transactionMode = SqlConfig.TransactionMode.ISOLATED)
)
@Transactional
class OpenApiSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Test
    void documentacaoPermaneceProtegidaForaDoPerfilDev() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
    }

    @Test
    void especificacaoOpenApiEUiDevemSerGeradasComAutenticacaoNoPerfilTest() throws Exception {
        Usuario usuario = new Usuario();
        usuario.setNome("OpenAPI test");
        usuario.setEmail("openapi@nexus.test");
        usuario.setSenha("encoded-test-password");
        usuario.setAtivo(true);
        usuarioRepository.saveAndFlush(usuario);

        String authorization = "Bearer " + jwtService.gerarToken(usuario.getEmail());

        mockMvc.perform(get("/v3/api-docs").header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.info.title").value("NEXUS API"))
                .andExpect(jsonPath("$.info.version").value("v1"))
                .andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['200'].content['application/json'].schema").exists())
                .andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['400'].content['application/problem+json'].schema").exists())
                .andExpect(jsonPath("$.paths['/api/v1/users/me'].get.security[0].bearerAuth").exists())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.components.schemas.UsuarioResponse.properties.senha").doesNotExist())
                .andExpect(jsonPath("$.components.schemas.TokenResponse.properties.refreshToken").doesNotExist())
                .andExpect(jsonPath("$.components.schemas.ApiError.properties.code").exists())
                .andExpect(jsonPath("$.components.schemas.ApiError.properties.fieldErrors").exists())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("X-CSRF-TOKEN")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("nexus_refresh")));

        mockMvc.perform(get("/swagger-ui/index.html").header(HttpHeaders.AUTHORIZATION, authorization))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_HTML));
    }
}
