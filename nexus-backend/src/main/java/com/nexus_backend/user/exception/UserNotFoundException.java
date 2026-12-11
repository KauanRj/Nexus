package com.nexus_backend.user.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public class UserNotFoundException extends ApiException {
    public UserNotFoundException() {
        super(ApiErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND,
                "Usuário não encontrado.");
    }
}
