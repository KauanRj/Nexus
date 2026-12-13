package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

/** Deliberately conflates missing and foreign-owned records. */
public final class NoteNotFoundException extends ApiException {
    public NoteNotFoundException() {
        super(ApiErrorCode.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND,
                "O recurso solicitado não foi encontrado.");
    }
}
