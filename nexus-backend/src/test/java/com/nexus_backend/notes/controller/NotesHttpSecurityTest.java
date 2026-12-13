package com.nexus_backend.notes.controller;

import com.nexus_backend.auth.service.AuthenticatedUsuarioDetails;
import com.nexus_backend.auth.service.CustomUserDetailsService;
import com.nexus_backend.notes.dto.NoteDtos.PageResponse;
import com.nexus_backend.notes.dto.NoteDtos.NoteSummaryResponse;
import com.nexus_backend.notes.service.NoteOrganizationService;
import com.nexus_backend.notes.service.NotesService;
import com.nexus_backend.notes.service.AuthenticatedUsuarioId;
import com.nexus_backend.shared.config.PasswordConfig;
import com.nexus_backend.shared.exception.GlobalExceptionHandler;
import com.nexus_backend.shared.security.SecurityConfig;
import com.nexus_backend.user.model.Usuario;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {NotesController.class, NotesOrganizationController.class})
@AutoConfigureMockMvc(addFilters = true)
@Import({SecurityConfig.class, PasswordConfig.class, GlobalExceptionHandler.class, AuthenticatedUsuarioId.class})
@EnableWebSecurity
@TestPropertySource(properties = {
        "nexus.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "nexus.jwt.access-expiration=900000",
        "nexus.security.cors.allowed-origins=https://app.nexus.test",
        "nexus.security.cookie-secure=true",
        "nexus.security.rate-limit.login.max-requests=100",
        "nexus.security.rate-limit.refresh.max-requests=100"
})
class NotesHttpSecurityTest {
    private static final String EMAIL="owner@nexus.test";
    private static final UUID OWNER=UUID.fromString("0140ef55-d33b-4b5b-bebc-284d57cd2a38");
    @Autowired MockMvc mvc;
    @MockitoBean com.nexus_backend.auth.service.JwtService jwt;
    @MockitoBean CustomUserDetailsService userDetails;
    @MockitoBean NotesService notes;
    @MockitoBean NoteOrganizationService organization;

    @BeforeEach void setup(){Usuario user=new Usuario();user.setId(OWNER);user.setEmail(EMAIL);user.setSenha("hash");user.setAtivo(true);when(jwt.validarToken("valid")).thenReturn(true);when(jwt.extrairEmail("valid")).thenReturn(EMAIL);when(userDetails.loadUserByUsername(EMAIL)).thenReturn(new AuthenticatedUsuarioDetails(user));}

    @Test void notesRequireAuthentication() throws Exception {
        mvc.perform(get("/api/v1/notes")).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
        verifyNoInteractions(notes);
    }
    @Test void listingUsesAuthenticatedOwnerAndReturnsPaginatedDto() throws Exception {
        when(notes.listar(eq(OWNER),nullable(String.class),nullable(UUID.class),nullable(UUID.class),nullable(Boolean.class),nullable(Boolean.class),anyString(),anyInt(),anyInt(),anyString(),anyString()))
                .thenReturn(new PageResponse<NoteSummaryResponse>(List.of(),0,20,0,0));
        mvc.perform(get("/api/v1/notes").header("Authorization","Bearer valid"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items").isArray()).andExpect(jsonPath("$.page").value(0));
        verify(notes).listar(eq(OWNER),nullable(String.class),nullable(UUID.class),nullable(UUID.class),nullable(Boolean.class),nullable(Boolean.class),eq("active"),eq(0),eq(20),eq("updatedAt"),eq("desc"));
    }
    @Test void mutationsKeepCsrfProtectionAndRequireIfMatch() throws Exception {
        String token="Bearer valid";
        mvc.perform(patch("/api/v1/notes/"+UUID.randomUUID()).header("Authorization",token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"novo\"}").with(csrf()))
                .andExpect(status().isPreconditionRequired()).andExpect(jsonPath("$.code").value("PRECONDITION_REQUIRED"));
        verifyNoInteractions(notes);
    }
}
