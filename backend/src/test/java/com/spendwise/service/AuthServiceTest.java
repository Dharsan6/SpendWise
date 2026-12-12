package com.spendwise.service;

import com.spendwise.dto.Requests;
import com.spendwise.dto.Responses;
import com.spendwise.entity.Category;
import com.spendwise.entity.User;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.CategoryRepository;
import com.spendwise.repository.UserRepository;
import com.spendwise.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository users;
    @Mock
    private CategoryRepository categories;

    private PasswordEncoder encoder;
    private JwtService jwt;
    private AuthService service;

    @BeforeEach
    void setUp() {
        encoder = new BCryptPasswordEncoder();
        jwt = new JwtService("spendwise-test-secret-key-minimum-32-bytes", 3600_000);
        service = new AuthService(users, categories, encoder, jwt);
    }

    @Test
    void registerHashesPasswordAndSeedsDefaultCategories() {
        when(users.existsByEmail("alice@example.com")).thenReturn(false);
        when(users.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(categories.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        Responses.Auth auth = service.register(new Requests.Register("Alice", "Alice@Example.com", "Password123!"));

        assertNotNull(auth.token());
        assertEquals("alice@example.com", auth.user().email());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(users).save(userCaptor.capture());
        assertTrue(encoder.matches("Password123!", userCaptor.getValue().getPasswordHash()));
        verify(categories, times(16)).save(any(Category.class));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(users.existsByEmail("alice@example.com")).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class,
                () -> service.register(new Requests.Register("Alice", "alice@example.com", "Password123!")));
        assertEquals(HttpStatus.CONFLICT, ex.status);
    }

    @Test
    void loginRejectsInvalidPassword() {
        User u = new User();
        u.setName("Alice");
        u.setEmail("alice@example.com");
        u.setPasswordHash(encoder.encode("CorrectPass1"));
        when(users.findByEmail("alice@example.com")).thenReturn(Optional.of(u));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.login(new Requests.Login("alice@example.com", "WrongPass1")));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.status);
    }

    @Test
    void changePasswordRequiresValidCurrentPassword() {
        User u = new User();
        u.setName("Alice");
        u.setEmail("alice@example.com");
        u.setPasswordHash(encoder.encode("OldPass123!"));

        ApiException bad = assertThrows(ApiException.class,
                () -> service.password(u, new Requests.PasswordInput("WrongOld", "NewPass123!")));
        assertEquals(HttpStatus.BAD_REQUEST, bad.status);

        service.password(u, new Requests.PasswordInput("OldPass123!", "NewPass123!"));
        assertTrue(encoder.matches("NewPass123!", u.getPasswordHash()));
        verify(users).save(u);
    }
}
