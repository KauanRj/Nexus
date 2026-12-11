package com.nexus_backend.shared.exception;

/** Códigos estáveis de erro expostos pela API. */
public enum ApiErrorCode {
    AUTHENTICATION_FAILED,
    AUTHENTICATION_REQUIRED,
    ACCESS_DENIED,
    REFRESH_TOKEN_INVALID,
    INITIAL_SETUP_COMPLETED,
    EMAIL_ALREADY_IN_USE,
    RESOURCE_NOT_FOUND,
    ACCOUNT_DISABLED,
    VALIDATION_ERROR,
    MALFORMED_JSON,
    DATA_CONFLICT,
    RATE_LIMITED,
    INTERNAL_ERROR
}
