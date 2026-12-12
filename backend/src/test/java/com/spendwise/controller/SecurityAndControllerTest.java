package com.spendwise.controller;

import com.spendwise.config.SecurityConfig;
import com.spendwise.dto.Responses;
import com.spendwise.entity.User;
import com.spendwise.enums.TransactionType;
import com.spendwise.repository.UserRepository;
import com.spendwise.security.JwtFilter;
import com.spendwise.security.JwtService;
import com.spendwise.service.AuthService;
import com.spendwise.service.FinanceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {AuthController.class, TransactionController.class})
@Import({SecurityConfig.class, JwtFilter.class})
class SecurityAndControllerTest {

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private AuthService authService;
    @MockitoBean
    private FinanceService financeService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserRepository userRepository;

    @Test
    void meRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication required"));
    }

    @Test
    void registerRejectsInvalidPayload() throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType("application/json")
                        .content("{\"name\":\"\",\"email\":\"not-an-email\",\"password\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void csvExportSanitizesFormulaInjection() throws Exception {
        User user = new User();
        user.setName("Alice");
        user.setEmail("alice@example.com");

        when(jwtService.email("valid-token")).thenReturn("alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(authService.current("alice@example.com")).thenReturn(user);
        when(financeService.transactions(any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(List.of(new Responses.TransactionView(
                        1L,
                        new BigDecimal("42.50"),
                        TransactionType.EXPENSE,
                        "=cmd|' /C calc'!A0",
                        LocalDate.of(2026, 12, 12),
                        new Responses.CategoryView(2L, "Food", TransactionType.EXPENSE, "Receipt", "#dc2626"))));

        mvc.perform(get("/api/transactions/export").header("Authorization", "Bearer valid-token"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"'=cmd|' /C calc'!A0\"")));
    }
}
