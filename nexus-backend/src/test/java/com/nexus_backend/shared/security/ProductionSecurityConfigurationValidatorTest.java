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
                new ProductionSecurityConfigurationValidator(environment, false);

        assertThrows(IllegalStateException.class, validator::afterPropertiesSet);
    }

    @Test
    void productionAcceptsSecureCookieConfiguration() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("prod");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, true);

        assertDoesNotThrow(validator::afterPropertiesSet);
    }

    @Test
    void developmentAllowsInsecureCookieForLocalHttp() {
        StandardEnvironment environment = new StandardEnvironment();
        environment.setActiveProfiles("dev");

        ProductionSecurityConfigurationValidator validator =
                new ProductionSecurityConfigurationValidator(environment, false);

        assertDoesNotThrow(validator::afterPropertiesSet);
    }
}
