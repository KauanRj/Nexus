package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public final class InvalidNoteContentException extends ApiException {
    public InvalidNoteContentException(String message) {
        super(ApiErrorCode.CONTENT_INVALID, HttpStatus.BAD_REQUEST, message);
    }
}
