package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public final class NoteRequestValidationException extends ApiException {
    public NoteRequestValidationException(String message) {
        super(ApiErrorCode.VALIDATION_ERROR, HttpStatus.BAD_REQUEST, message);
    }
}
