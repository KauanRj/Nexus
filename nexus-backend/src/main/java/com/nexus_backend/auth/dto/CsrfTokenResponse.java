package com.nexus_backend.auth.dto;

public record CsrfTokenResponse(
        String token,
        String headerName
) {
}
