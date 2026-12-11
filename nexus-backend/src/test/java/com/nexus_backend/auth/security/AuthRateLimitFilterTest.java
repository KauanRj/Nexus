package com.nexus_backend.auth.security;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Assertions;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.ObjectMapper;

import java.io.OutputStream;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import org.mockito.ArgumentCaptor;

class AuthRateLimitFilterTest {

    @Test
    void bloqueiaTentativaAcimaDoLimiteCom429EProblemDetail() throws Exception {
        MutableClock clock = new MutableClock();
        ObjectMapper objectMapper = mock(ObjectMapper.class);
        AuthRateLimitFilter filter = new AuthRateLimitFilter(
                1, 2, Duration.ofMinutes(1), clock, objectMapper);

        perform(filter, "/api/v1/auth/login", "192.0.2.1", mock(FilterChain.class));
        MockHttpServletResponse limitedResponse = new MockHttpServletResponse();
        filter.doFilter(request("/api/v1/auth/login", "192.0.2.1"), limitedResponse, mock(FilterChain.class));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS.value(), limitedResponse.getStatus());
        assertEquals("60", limitedResponse.getHeader("Retry-After"));
        org.junit.jupiter.api.Assertions.assertTrue(
                org.springframework.http.MediaType.parseMediaType(limitedResponse.getContentType())
                        .isCompatibleWith(org.springframework.http.MediaType.APPLICATION_PROBLEM_JSON));
        ArgumentCaptor<ProblemDetail> problemCaptor = ArgumentCaptor.forClass(ProblemDetail.class);
        verify(objectMapper).writeValue(any(OutputStream.class), problemCaptor.capture());
        assertEquals("RATE_LIMITED", problemCaptor.getValue().getProperties().get("code"));
        assertEquals("Muitas tentativas. Aguarde um pouco e tente novamente.",
                problemCaptor.getValue().getDetail());
    }

    @Test
    void renovaLimiteDepoisDaJanelaESeparaClientes() throws Exception {
        MutableClock clock = new MutableClock();
        AuthRateLimitFilter filter = new AuthRateLimitFilter(
                1, 1, Duration.ofSeconds(30), clock, mock(ObjectMapper.class));

        perform(filter, "/api/v1/auth/refresh", "192.0.2.1", mock(FilterChain.class));
        MockHttpServletResponse anotherClient = perform(
                filter, "/api/v1/auth/refresh", "192.0.2.2", mock(FilterChain.class));
        assertEquals(HttpStatus.OK.value(), anotherClient.getStatus());

        clock.advance(Duration.ofSeconds(30));
        MockHttpServletResponse afterWindow = perform(
                filter, "/api/v1/auth/refresh", "192.0.2.1", mock(FilterChain.class));
        assertEquals(HttpStatus.OK.value(), afterWindow.getStatus());
    }

    @Test
    void limitaRotasIndependentesENaoConfiaEmCabecalhoForwarded() throws Exception {
        AuthRateLimitFilter filter = new AuthRateLimitFilter(
                1, 1, Duration.ofMinutes(1), Clock.systemUTC(), mock(ObjectMapper.class));

        perform(filter, "/api/v1/auth/login", "192.0.2.1", mock(FilterChain.class));
        MockHttpServletRequest request = request("/api/v1/auth/refresh", "192.0.2.1");
        request.addHeader("X-Forwarded-For", "198.51.100.77");
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, mock(FilterChain.class));

        assertEquals(HttpStatus.OK.value(), response.getStatus());
    }

    @Test
    void naoLimitaOutrosMetodosOuRotas() throws Exception {
        ObjectMapper objectMapper = mock(ObjectMapper.class);
        AuthRateLimitFilter filter = new AuthRateLimitFilter(
                1, 1, Duration.ofMinutes(1), Clock.systemUTC(), objectMapper);
        MockHttpServletRequest request = request("/api/v1/auth/login", "192.0.2.1");
        request.setMethod("GET");
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        assertDoesNotThrow(() -> filter.doFilter(request, response, chain));
        verify(chain).doFilter(request, response);
        verify(objectMapper, never()).writeValue(any(OutputStream.class), any());
    }

    @Test
    void rejeitaLimitesOuJanelasInvalidos() {
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> new AuthRateLimitFilter(0, 1, Duration.ofMinutes(1), Clock.systemUTC(), mock(ObjectMapper.class)));
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> new AuthRateLimitFilter(1, 1, Duration.ofNanos(1), Clock.systemUTC(), mock(ObjectMapper.class)));
    }

    private static MockHttpServletResponse perform(
            AuthRateLimitFilter filter,
            String path,
            String ip,
            FilterChain chain
    ) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request(path, ip), response, chain);
        return response;
    }

    private static MockHttpServletRequest request(String path, String ip) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", path);
        request.setServletPath(path);
        request.setRemoteAddr(ip);
        return request;
    }

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
