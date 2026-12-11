package com.nexus_backend.shared.security;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Arrays;

@Component
public class ProductionSecurityConfigurationValidator implements InitializingBean {

    private final Environment environment;
    private final boolean secureCookie;
    private final String allowedCorsOrigins;

    public ProductionSecurityConfigurationValidator(
            Environment environment,
            @Value("${nexus.security.cookie-secure:false}") boolean secureCookie,
            @Value("${nexus.security.cors.allowed-origins:}") String allowedCorsOrigins
    ) {
        this.environment = environment;
        this.secureCookie = secureCookie;
        this.allowedCorsOrigins = allowedCorsOrigins;
    }

    @Override
    public void afterPropertiesSet() {
        if (environment.acceptsProfiles(Profiles.of("prod")) && !secureCookie) {
            throw new IllegalStateException(
                    "O perfil prod exige nexus.security.cookie-secure=true."
            );
        }

        if (environment.acceptsProfiles(Profiles.of("prod"))) {
            validateProductionOrigins();
        }
    }

    private void validateProductionOrigins() {
        if (allowedCorsOrigins == null || allowedCorsOrigins.isBlank()) {
            throw new IllegalStateException(
                    "O perfil prod exige ao menos uma origem CORS HTTPS explícita."
            );
        }

        boolean invalidOrigin = Arrays.stream(allowedCorsOrigins.split(","))
                .map(String::trim)
                .anyMatch(origin -> !isExactHttpsOrigin(origin));
        if (invalidOrigin) {
            throw new IllegalStateException(
                    "O perfil prod aceita somente origens CORS HTTPS explícitas, sem curingas."
            );
        }
    }

    private static boolean isExactHttpsOrigin(String origin) {
        if (origin.isEmpty() || origin.contains("*")) {
            return false;
        }

        try {
            URI uri = new URI(origin);
            int port = uri.getPort();
            return "https".equalsIgnoreCase(uri.getScheme())
                    && uri.getHost() != null
                    && uri.getUserInfo() == null
                    && (uri.getPath() == null || uri.getPath().isEmpty())
                    && uri.getQuery() == null
                    && uri.getFragment() == null
                    && (port == -1 || (port >= 1 && port <= 65535));
        } catch (URISyntaxException exception) {
            return false;
        }
    }
}
