package com.nexus_backend.user.exception;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiException;
import org.springframework.http.HttpStatus;

public class AccountDisabledException extends ApiException {
    public AccountDisabledException() {
        super(ApiErrorCode.ACCOUNT_DISABLED, HttpStatus.FORBIDDEN,
                "Esta conta está desativada.");
    }
}
