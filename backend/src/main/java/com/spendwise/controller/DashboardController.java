package com.spendwise.controller;

import com.spendwise.dto.Responses;
import com.spendwise.service.AuthService;
import com.spendwise.service.FinanceService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api")
public class DashboardController {

    private final FinanceService finance;
    private final AuthService auth;

    public DashboardController(FinanceService finance, AuthService auth) {
        this.finance = finance;
        this.auth = auth;
    }

    @GetMapping("/dashboard/summary")
    public Responses.Summary summary(
            Authentication a,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        LocalDate now = LocalDate.now();
        int m = (month == null || month < 1 || month > 12) ? now.getMonthValue() : month;
        int y = (year == null || year < 2000 || year > 2100) ? now.getYear() : year;
        return finance.summary(auth.current(a.getName()), m, y);
    }

    @GetMapping("/analytics/income-expense")
    public Responses.Summary analytics(
            Authentication a,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        LocalDate now = LocalDate.now();
        int m = (month == null || month < 1 || month > 12) ? now.getMonthValue() : month;
        int y = (year == null || year < 2000 || year > 2100) ? now.getYear() : year;
        return finance.summary(auth.current(a.getName()), m, y);
    }
}
