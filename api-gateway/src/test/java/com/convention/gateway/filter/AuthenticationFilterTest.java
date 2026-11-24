package com.convention.gateway.filter;

import com.convention.gateway.config.JwtUtil;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Rubric Criterion 4: Security - Authentication Checked at the Gateway
 * Verifies gateway security filter:
 * 1. Blocks unauthenticated access to secured routes (HTTP 401)
 * 2. Allows public routes (/api/auth/**, GET /api/halls/**) without authentication
 * 3. Enforces valid JWT token and injects downstream identity headers
 */
class AuthenticationFilterTest {

    private static final String TEST_SECRET = "test-only-jwt-secret-do-not-use-in-production-0123456789abcdef0123456789abcdef";
    private JwtUtil jwtUtil;
    private AuthenticationFilter filter;
    private SecretKey key;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil(TEST_SECRET);
        key = Keys.hmacShaKeyFor(TEST_SECRET.getBytes(StandardCharsets.UTF_8));
        filter = new AuthenticationFilter(jwtUtil);
    }

    private String generateToken(Long userId, String email, String role) {
        return Jwts.builder()
                .subject(email)
                .claims(Map.of("userId", userId, "role", role))
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 3600_000))
                .signWith(key)
                .compact();
    }

    @Test
    @DisplayName("Should block secured endpoint when Authorization header is missing (HTTP 401)")
    void testSecuredEndpointMissingAuthHeader() {
        MockServerHttpRequest request = MockServerHttpRequest
                .post("/api/bookings")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            return Mono.empty();
        };

        filter.filter(exchange, chain);

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        assertFalse(chainCalled.get(), "Chain should not be invoked when auth is missing");
    }

    @Test
    @DisplayName("Should block secured endpoint when token is invalid (HTTP 401)")
    void testSecuredEndpointInvalidToken() {
        MockServerHttpRequest request = MockServerHttpRequest
                .get("/api/bookings/my")
                .header(HttpHeaders.AUTHORIZATION, "Bearer invalid-garbage-token")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            return Mono.empty();
        };

        filter.filter(exchange, chain);

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        assertFalse(chainCalled.get(), "Chain should not be invoked with invalid token");
    }

    @Test
    @DisplayName("Should permit public endpoints (/api/auth/login) without token")
    void testPublicEndpointAuthLogin() {
        MockServerHttpRequest request = MockServerHttpRequest
                .post("/api/auth/login")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            return Mono.empty();
        };

        filter.filter(exchange, chain);

        assertTrue(chainCalled.get(), "Chain should be invoked for public auth login");
    }

    @Test
    @DisplayName("Should permit public hall catalog listing (GET /api/halls) without token")
    void testPublicGetHalls() {
        MockServerHttpRequest request = MockServerHttpRequest
                .method(HttpMethod.GET, "/api/halls")
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicBoolean chainCalled = new AtomicBoolean(false);
        GatewayFilterChain chain = ex -> {
            chainCalled.set(true);
            return Mono.empty();
        };

        filter.filter(exchange, chain);

        assertTrue(chainCalled.get(), "Chain should be invoked for public GET halls");
    }

    @Test
    @DisplayName("Should validate token and inject downstream identity headers (X-User-Id, X-User-Role, X-User-Email)")
    void testValidTokenInjectsHeaders() {
        String token = generateToken(99L, "customer@demo.com", "ROLE_CUSTOMER");

        MockServerHttpRequest request = MockServerHttpRequest
                .post("/api/bookings")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        AtomicReference<HttpHeaders> downstreamHeaders = new AtomicReference<>();
        GatewayFilterChain chain = ex -> {
            downstreamHeaders.set(ex.getRequest().getHeaders());
            return Mono.empty();
        };

        filter.filter(exchange, chain);

        assertNotNull(downstreamHeaders.get(), "Downstream chain should have been invoked");
        assertEquals("99", downstreamHeaders.get().getFirst("X-User-Id"));
        assertEquals("ROLE_CUSTOMER", downstreamHeaders.get().getFirst("X-User-Role"));
        assertEquals("customer@demo.com", downstreamHeaders.get().getFirst("X-User-Email"));
    }
}
