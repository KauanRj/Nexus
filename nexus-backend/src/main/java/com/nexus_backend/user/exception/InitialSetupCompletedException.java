package com.nexus_backend.user.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public class InitialSetupCompletedException extends ApiException {
    public InitialSetupCompletedException() {
        super(ApiErrorCode.INITIAL_SETUP_COMPLETED, HttpStatus.CONFLICT,
                "A configuração inicial já foi realizada.");
    }
}
