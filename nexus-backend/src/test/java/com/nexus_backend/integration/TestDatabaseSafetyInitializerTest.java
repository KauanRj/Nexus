package com.nexus_backend.integration;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.context.support.GenericApplicationContext;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class TestDatabaseSafetyInitializerTest {

    private final TestDatabaseSafetyInitializer initializer = new TestDatabaseSafetyInitializer();

    @Test
    void devePermitirSomenteUrlDoBancoDeTesteComFlywayECredenciais() {
        MockEnvironment environment = environmentFor("jdbc:postgresql://localhost:5432/nexus_test_db");

        assertDoesNotThrow(() -> initializer.initialize(context(environment)));
    }

    @Test
    void deveBloquearBancoDeDesenvolvimentoAntesDaInicializacao() {
        MockEnvironment environment = environmentFor("jdbc:postgresql://localhost:5432/nexus_db");

        assertThrows(IllegalStateException.class, () -> initializer.initialize(context(environment)));
    }

    @Test
    void deveBloquearQualquerOutroNomeDeBanco() {
        MockEnvironment environment = environmentFor("jdbc:postgresql://localhost:5432/outro_banco");

        assertThrows(IllegalStateException.class, () -> initializer.initialize(context(environment)));
    }

    @Test
    void deveBloquearMigrationsDesabilitadasOuCredenciaisAusentes() {
        MockEnvironment flywayDisabled = environmentFor("jdbc:postgresql://localhost:5432/nexus_test_db");
        flywayDisabled.setProperty("spring.flyway.enabled", "false");
        assertThrows(IllegalStateException.class, () -> initializer.initialize(context(flywayDisabled)));

        MockEnvironment missingCredentials = environmentFor("jdbc:postgresql://localhost:5432/nexus_test_db");
        missingCredentials.setProperty("spring.datasource.password", " ");
        assertThrows(IllegalStateException.class, () -> initializer.initialize(context(missingCredentials)));
    }

    private static MockEnvironment environmentFor(String url) {
        return new MockEnvironment()
                .withProperty("spring.datasource.url", url)
                .withProperty("spring.datasource.username", "test-user")
                .withProperty("spring.datasource.password", "test-password")
                .withProperty("spring.flyway.enabled", "true");
    }

    private static GenericApplicationContext context(MockEnvironment environment) {
        GenericApplicationContext context = new GenericApplicationContext();
        context.setEnvironment(environment);
        return context;
    }
}
