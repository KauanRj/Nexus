package com.nexus_backend.auth.security;

import com.nexus_backend.shared.exception.ApiErrorCode;
import com.nexus_backend.shared.exception.ApiErrorResponseFactory;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

/** Bounded per-process rate limit for public session endpoints. */
public final class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final String LOGIN_PATH = "/api/v1/auth/login";
    private static final String REFRESH_PATH = "/api/v1/auth/refresh";
    private static final int MAX_CLIENT_BUCKETS = 10_000;
    private static final String RATE_LIMIT_MESSAGE =
            "Muitas tentativas. Aguarde um pouco e tente novamente.";

    private final int loginLimit;
    private final int refreshLimit;
    private final Duration window;
    private final Clock clock;
    private final ObjectMapper objectMapper;
    private final Map<String, WindowState> windows = new LinkedHashMap<>(128, 0.75f, true);

    public AuthRateLimitFilter(
            int loginLimit,
            int refreshLimit,
            Duration window,
            Clock clock,
            ObjectMapper objectMapper
    ) {
        if (loginLimit < 1 || refreshLimit < 1 || window.toMillis() < 1) {
            throw new IllegalArgumentException("Os limites de autenticação devem ser positivos.");
        }
        this.loginLimit = loginLimit;
        this.refreshLimit = refreshLimit;
        this.window = window;
        this.clock = clock;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod())
                || !(LOGIN_PATH.equals(request.getServletPath())
                || REFRESH_PATH.equals(request.getServletPath()));
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getServletPath();
        int limit = LOGIN_PATH.equals(path) ? loginLimit : refreshLimit;
        String bucketKey = path + '|' + request.getRemoteAddr();
        long retryAfterMillis = registerRequest(bucketKey, limit);

        if (retryAfterMillis > 0) {
            writeRateLimitResponse(response, request, retryAfterMillis);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private long registerRequest(String key, int limit) {
        long now = clock.millis();
        long windowMillis = window.toMillis();

        synchronized (windows) {
            WindowState state = windows.get(key);
            if (state == null || now - state.startedAtMillis() >= windowMillis) {
                if (state == null && windows.size() >= MAX_CLIENT_BUCKETS) {
                    Iterator<String> oldest = windows.keySet().iterator();
                    if (oldest.hasNext()) {
                        oldest.next();
                        oldest.remove();
                    }
                }
                windows.put(key, new WindowState(now, 1));
                return 0;
            }

            int count = state.count() + 1;
            windows.put(key, new WindowState(state.startedAtMillis(), count));
            if (count <= limit) {
                return 0;
            }
            return Math.max(1, state.startedAtMillis() + windowMillis - now);
        }
    }

    private void writeRateLimitResponse(
            HttpServletResponse response,
            HttpServletRequest request,
            long retryAfterMillis
    ) throws IOException {
        long retryAfterSeconds = Math.max(1, (retryAfterMillis + 999) / 1000);
        ProblemDetail problem = ApiErrorResponseFactory.create(
                HttpStatus.TOO_MANY_REQUESTS,
                ApiErrorCode.RATE_LIMITED,
                RATE_LIMIT_MESSAGE,
                request.getRequestURI(),
                Map.of()
        );

        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", Long.toString(retryAfterSeconds));
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getOutputStream(), problem);
    }

    private record WindowState(long startedAtMillis, int count) {
    }
}
