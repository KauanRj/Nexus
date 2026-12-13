package com.nexus_backend.notes.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public final class PreconditionFailedException extends ApiException {
    public PreconditionFailedException() {
        super(ApiErrorCode.PRECONDITION_FAILED, HttpStatus.PRECONDITION_FAILED,
                "A anotação foi alterada desde a última leitura. Atualize os dados antes de tentar novamente.");
    }
}
