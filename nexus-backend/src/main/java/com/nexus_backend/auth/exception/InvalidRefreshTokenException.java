package com.nexus_backend.auth.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public class InvalidRefreshTokenException extends ApiException {
    public InvalidRefreshTokenException() {
        super(ApiErrorCode.REFRESH_TOKEN_INVALID, HttpStatus.UNAUTHORIZED,
                "A sessão expirou. Entre novamente.");
    }
}
