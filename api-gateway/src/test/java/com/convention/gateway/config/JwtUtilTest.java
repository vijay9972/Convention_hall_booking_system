package com.convention.gateway.config;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Rubric Criterion 4: Security
 * Verifies JWT token validation, claim extraction, and tamper detection at the Gateway.
 */
class JwtUtilTest {

    private static final String SECRET = "test-only-jwt-secret-do-not-use-in-production-0123456789abcdef0123456789abcdef";
    private JwtUtil jwtUtil;
    private SecretKey key;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil(SECRET);
        key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
    }

    private String generateToken(String email, Long userId, String role, long expirationMs) {
        return Jwts.builder()
                .subject(email)
                .claims(Map.of("userId", userId, "role", role))
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + expirationMs))
                .signWith(key)
                .compact();
    }

    @Test
    @DisplayName("Should successfully validate genuine active token and extract claims")
    void testValidToken() {
        String token = generateToken("admin@demo.com", 1L, "ADMIN", 3600_000);

        assertTrue(jwtUtil.validateToken(token), "Valid token must pass verification");
        assertEquals("admin@demo.com", jwtUtil.extractEmail(token));
        assertEquals("1", jwtUtil.extractUserId(token));
        assertEquals("ADMIN", jwtUtil.extractRole(token));
    }

    @Test
    @DisplayName("Should reject expired token")
    void testExpiredToken() {
        String expiredToken = generateToken("customer@demo.com", 2L, "CUSTOMER", -10_000);

        assertFalse(jwtUtil.validateToken(expiredToken), "Expired token must be rejected");
    }

    @Test
    @DisplayName("Should reject tampered or malformed token")
    void testTamperedToken() {
        String validToken = generateToken("user@demo.com", 3L, "CUSTOMER", 3600_000);
        String tamperedToken = validToken.substring(0, validToken.length() - 5) + "abcde";

        assertFalse(jwtUtil.validateToken(tamperedToken), "Tampered signature must be rejected");
    }
}
