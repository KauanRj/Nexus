package com.nexus_backend.shared.exception;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;
import java.util.Map;

/** Schema documental do ProblemDetail emitido pela API. */
@Schema(name = "ApiError", description = "Problem Details com campos de compatibilidade e erros por campo.")
public record ApiErrorDocument(
        String type,
        String title,
        int status,
        String detail,
        String instance,
        boolean success,
        String code,
        String message,
        Map<String, List<String>> fieldErrors
) {
}
