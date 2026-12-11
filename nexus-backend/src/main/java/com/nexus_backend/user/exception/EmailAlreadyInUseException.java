package com.nexus_backend.user.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public class EmailAlreadyInUseException extends ApiException {
    public EmailAlreadyInUseException() {
        super(ApiErrorCode.EMAIL_ALREADY_IN_USE, HttpStatus.CONFLICT,
                "Este email já está sendo utilizado.");
    }
}
