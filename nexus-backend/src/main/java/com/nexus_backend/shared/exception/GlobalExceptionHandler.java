package com.nexus_backend.shared.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> tratarErroDeDominio(
            ApiException exception,
            HttpServletRequest request
    ) {
        return resposta(exception.getStatus(), exception.getErrorCode(),
                exception.getMessage(), request, Map.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> tratarFalhaDeAutenticacao(
            AuthenticationException exception,
            HttpServletRequest request
    ) {
        return resposta(HttpStatus.UNAUTHORIZED, ApiErrorCode.AUTHENTICATION_FAILED,
                "Credenciais inválidas.", request, Map.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> tratarValidacao(
            MethodArgumentNotValidException exception,
            HttpServletRequest request
    ) {
        Map<String, List<String>> fieldErrors = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .filter(error -> error.getDefaultMessage() != null)
                .collect(Collectors.groupingBy(
                        error -> error.getField(),
                        TreeMap::new,
                        Collectors.mapping(error -> error.getDefaultMessage(), Collectors.toList())
                ));
        String message = fieldErrors.values().stream()
                .flatMap(List::stream)
                .distinct()
                .collect(Collectors.joining("; "));
        if (message.isBlank()) {
            message = "Os dados enviados são inválidos.";
        }
        return resposta(HttpStatus.BAD_REQUEST, ApiErrorCode.VALIDATION_ERROR,
                message, request, fieldErrors);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ProblemDetail> tratarJsonMalformado(
            HttpMessageNotReadableException exception,
            HttpServletRequest request
    ) {
        return resposta(HttpStatus.BAD_REQUEST, ApiErrorCode.MALFORMED_JSON,
                "O corpo da requisição é inválido ou está malformado.", request, Map.of());
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ProblemDetail> tratarRotaInexistente(
            NoResourceFoundException exception,
            HttpServletRequest request
    ) {
        return resposta(HttpStatus.NOT_FOUND, ApiErrorCode.RESOURCE_NOT_FOUND,
                "O recurso solicitado não foi encontrado.", request, Map.of());
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> tratarIntegridade(
            DataIntegrityViolationException exception,
            HttpServletRequest request
    ) {
        return resposta(HttpStatus.CONFLICT, ApiErrorCode.DATA_CONFLICT,
                "Não foi possível concluir a operação devido a um conflito de dados.",
                request, Map.of());
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ProblemDetail> tratarConcorrencia(Exception exception, HttpServletRequest request) {
        return resposta(HttpStatus.PRECONDITION_FAILED, ApiErrorCode.PRECONDITION_FAILED,
                "A anotação foi alterada por outra operação. Recarregue os dados antes de tentar novamente.", request, Map.of());
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ProblemDetail> tratarParametroInvalido(MethodArgumentTypeMismatchException exception, HttpServletRequest request) {
        return resposta(HttpStatus.BAD_REQUEST, ApiErrorCode.VALIDATION_ERROR,
                "Um parâmetro da requisição possui formato inválido.", request, Map.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> tratarErroInterno(
            Exception exception,
            HttpServletRequest request
    ) {
        return resposta(HttpStatus.INTERNAL_SERVER_ERROR, ApiErrorCode.INTERNAL_ERROR,
                "Ocorreu um erro interno. Tente novamente mais tarde.", request, Map.of());
    }

    private ResponseEntity<ProblemDetail> resposta(
            HttpStatus status,
            ApiErrorCode code,
            String message,
            HttpServletRequest request,
            Map<String, List<String>> fieldErrors
    ) {
        ProblemDetail problem = ApiErrorResponseFactory.create(
                status, code, message, request.getRequestURI(), fieldErrors);
        return ResponseEntity.status(status).body(problem);
    }
}
