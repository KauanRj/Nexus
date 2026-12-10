package com.nexus_backend.integration;

import org.junit.jupiter.api.extension.ConditionEvaluationResult;
import org.junit.jupiter.api.extension.ExecutionCondition;
import org.junit.jupiter.api.extension.ExtensionContext;

/** Skips database-backed tests until explicit test-database credentials are configured. */
public class PostgresIntegrationEnvironmentCondition implements ExecutionCondition {

    @Override
    public ConditionEvaluationResult evaluateExecutionCondition(ExtensionContext context) {
        boolean hasUsername = hasValue(System.getenv("NEXUS_TEST_DB_USERNAME"));
        boolean hasPassword = hasValue(System.getenv("NEXUS_TEST_DB_PASSWORD"));

        if (!hasUsername || !hasPassword) {
            return ConditionEvaluationResult.disabled(
                    "Configure NEXUS_TEST_DB_USERNAME e NEXUS_TEST_DB_PASSWORD para executar a integração PostgreSQL."
            );
        }

        return ConditionEvaluationResult.enabled("Credenciais do banco de testes configuradas.");
    }

    private static boolean hasValue(String value) {
        return value != null && !value.isBlank();
    }
}
