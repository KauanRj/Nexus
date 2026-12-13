package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public final class PreconditionRequiredException extends ApiException {
    public PreconditionRequiredException() {
        super(ApiErrorCode.PRECONDITION_REQUIRED, HttpStatus.PRECONDITION_REQUIRED,
                "Envie o ETag atual no cabeçalho If-Match para alterar esta anotação.");
    }
}
