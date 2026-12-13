package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public final class NoteStateConflictException extends ApiException {
    public NoteStateConflictException(String message) {
        super(ApiErrorCode.NOTE_STATE_CONFLICT, HttpStatus.CONFLICT, message);
    }
}
