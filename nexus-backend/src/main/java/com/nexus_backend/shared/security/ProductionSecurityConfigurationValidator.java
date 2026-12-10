package com.nexus_backend.shared.security;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
public class ProductionSecurityConfigurationValidator implements InitializingBean {

    private final Environment environment;
    private final boolean secureCookie;

    public ProductionSecurityConfigurationValidator(
            Environment environment,
            @Value("${nexus.security.cookie-secure:false}") boolean secureCookie
    ) {
        this.environment = environment;
        this.secureCookie = secureCookie;
    }

    @Override
    public void afterPropertiesSet() {
        if (environment.acceptsProfiles(Profiles.of("prod")) && !secureCookie) {
            throw new IllegalStateException(
                    "O perfil prod exige nexus.security.cookie-secure=true."
            );
        }
    }
}
