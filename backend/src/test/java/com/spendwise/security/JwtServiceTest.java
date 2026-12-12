package com.spendwise.security;

import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = "spendwise-test-secret-key-minimum-32-bytes";

    @Test
    void createsAndParsesValidToken() {
        JwtService jwt = new JwtService(SECRET, 60_000);
        String token = jwt.create("alice@example.com");
        assertNotNull(token);
        assertEquals("alice@example.com", jwt.email(token));
    }

    @Test
    void rejectsExpiredToken() {
        JwtService jwt = new JwtService(SECRET, -1_000);
        String token = jwt.create("alice@example.com");
        assertThrows(JwtException.class, () -> jwt.email(token));
    }

    @Test
    void rejectsShortSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtService("too-short", 60_000));
    }
}
