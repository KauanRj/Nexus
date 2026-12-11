package com.nexus_backend.shared.security;

import org.junit.jupiter.api.Test;
import org.springframework.core.env.StandardEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ProductionSecurityConfigurationValidatorTest {

    @Test
    void productionRejectsInsecureCookieConfiguration() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, false, "https://app.nexus.test");

        assertThrows(IllegalStateException.class, validator::afterPropertiesSet);
    }

    @Test
    void productionAcceptsSecureCookieConfiguration() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, true, "https://app.nexus.test");

        assertDoesNotThrow(validator::afterPropertiesSet);
    }

    @Test
    void developmentAllowsInsecureCookieForLocalHttp() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("dev");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, false, "http://localhost:5173");

        assertDoesNotThrow(validator::afterPropertiesSet);
    }

    @Test
    void productionRejectsWildcardCorsOrigin() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, true, "*");

        assertThrows(IllegalStateException.class, validator::afterPropertiesSet);
    }

    @Test
    void productionRejectsHttpCorsOrigin() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, true, "http://app.nexus.test");

        assertThrows(IllegalStateException.class, validator::afterPropertiesSet);
    }

    @Test
    void productionRejectsOriginWithPathOrCredentials() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator pathValidator =
                new ProductionSecurityConfigurationValidator(environment, true, "https://app.nexus.test/path");
        ProductionSecurityConfigurationValidator credentialsValidator =
                new ProductionSecurityConfigurationValidator(environment, true, "https://user@app.nexus.test");

        assertThrows(IllegalStateException.class, pathValidator::afterPropertiesSet);
        assertThrows(IllegalStateException.class, credentialsValidator::afterPropertiesSet);
    }

    @Test
    void productionRejectsMissingCorsOrigins() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, true, " ");

        assertThrows(IllegalStateException.class, validator::afterPropertiesSet);
    }
}
