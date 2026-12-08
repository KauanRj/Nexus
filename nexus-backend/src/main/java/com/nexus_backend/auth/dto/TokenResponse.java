
package com.nexus_backend.auth.dto;

public record TokenResponse(

        String accessToken,

        String tokenType,

        long expiresIn

) {
}
