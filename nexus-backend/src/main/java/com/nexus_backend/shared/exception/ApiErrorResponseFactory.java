package com.nexus_backend.shared.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;

import java.net.URI;
import java.util.List;
import java.util.Map;

public final class ApiErrorResponseFactory {

    private ApiErrorResponseFactory() {
    }

    public static ProblemDetail create(
            HttpStatus status,
            ApiErrorCode code,
            String message,
            String path,
            Map<String, List<String>> fieldErrors
    ) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, message);
        problem.setTitle(titleFor(status));
        if (path != null && !path.isBlank()) {
            problem.setInstance(URI.create(path));
        }
        problem.setProperty("success", false);
        problem.setProperty("code", code.name());
        // Campo mantido para compatibilidade com o consumidor atual do frontend.
        problem.setProperty("message", message);
        problem.setProperty("fieldErrors", fieldErrors == null ? Map.of() : fieldErrors);
        return problem;
    }

    private static String titleFor(HttpStatus status) {
        return switch (status) {
            case BAD_REQUEST -> "Requisição inválida";
            case UNAUTHORIZED -> "Autenticação necessária";
            case FORBIDDEN -> "Acesso negado";
            case NOT_FOUND -> "Recurso não encontrado";
            case CONFLICT -> "Conflito";
            case PRECONDITION_FAILED -> "Versão desatualizada";
            case PRECONDITION_REQUIRED -> "Pré-condição necessária";
            case TOO_MANY_REQUESTS -> "Muitas requisições";
            default -> status.is5xxServerError() ? "Erro interno" : status.getReasonPhrase();
        };
    }
}
