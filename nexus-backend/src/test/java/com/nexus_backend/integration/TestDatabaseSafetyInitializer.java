package com.nexus_backend.integration;

import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.Environment;

import java.net.URI;

/** Validates the effective datasource URL before the application context can start Flyway. */
public class TestDatabaseSafetyInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

    private static final String EXPECTED_DATABASE = "nexus_test_db";
    private static final String POSTGRES_JDBC_PREFIX = "jdbc:postgresql:";

    @Override
    public void initialize(ConfigurableApplicationContext context) {
        Environment environment = context.getEnvironment();
        String datasourceUrl = environment.getProperty("spring.datasource.url");

        if (datasourceUrl == null || !datasourceUrl.startsWith(POSTGRES_JDBC_PREFIX)) {
            throw new IllegalStateException("Testes de integração exigem uma URL JDBC PostgreSQL para nexus_test_db.");
        }

        String databaseName = extractDatabaseName(datasourceUrl);
        if (!EXPECTED_DATABASE.equals(databaseName)) {
            throw new IllegalStateException("Inicialização interrompida: o perfil test só pode usar nexus_test_db.");
        }

        if (!Boolean.parseBoolean(environment.getProperty("spring.flyway.enabled", "true"))) {
            throw new IllegalStateException("Flyway deve permanecer habilitado nos testes de integração PostgreSQL.");
        }

        requireValue(environment.getProperty("spring.datasource.username"), "NEXUS_TEST_DB_USERNAME");
        requireValue(environment.getProperty("spring.datasource.password"), "NEXUS_TEST_DB_PASSWORD");
    }

    private static String extractDatabaseName(String jdbcUrl) {
        try {
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            String path = uri.getPath();
            if (path == null || path.length() < 2 || path.indexOf('/', 1) >= 0) {
                return "";
            }
            return path.substring(1);
        } catch (IllegalArgumentException exception) {
            return "";
        }
    }

    private static void requireValue(String value, String variableName) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Configure " + variableName + " antes de iniciar os testes de integração.");
        }
    }
}
