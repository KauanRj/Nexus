package com.nexus_backend.notes.service;

import com.nexus_backend.auth.service.AuthenticatedUsuarioDetails;
import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class AuthenticatedUsuarioId {
    public UUID from(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof AuthenticatedUsuarioDetails details)
                || details.getUsuario().getId() == null) {
            throw new ApiExceptionInterna();
        }
        return details.getUsuario().getId();
    }

    private static final class ApiExceptionInterna extends ApiException {
        private ApiExceptionInterna() {
            super(ApiErrorCode.AUTHENTICATION_REQUIRED, HttpStatus.UNAUTHORIZED,
                    "Autenticação necessária para acessar este recurso.");
        }
    }
}
