package com.spendwise.controller;

import com.spendwise.dto.Requests;
import com.spendwise.dto.Responses;
import com.spendwise.service.AuthService;
import com.spendwise.service.FinanceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

    private final FinanceService finance;
    private final AuthService auth;

    public BudgetController(FinanceService finance, AuthService auth) {
        this.finance = finance;
        this.auth = auth;
    }

    private int month(Integer n) {
        return (n == null || n < 1 || n > 12) ? LocalDate.now().getMonthValue() : n;
    }

    private int year(Integer n) {
        return (n == null || n < 2000 || n > 2100) ? LocalDate.now().getYear() : n;
    }

    @GetMapping
    public List<Responses.BudgetView> list(
            Authentication a,
            @RequestParam(required = false) Integer month,
            @RequestParam(required = false) Integer year) {
        return finance.budgets(auth.current(a.getName()), month(month), year(year));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Responses.BudgetView add(Authentication a, @Valid @RequestBody Requests.BudgetInput r) {
        return finance.addBudget(auth.current(a.getName()), r);
    }

    @PutMapping("/{id}")
    public Responses.BudgetView edit(
            Authentication a,
            @PathVariable Long id,
            @Valid @RequestBody Requests.BudgetInput r) {
        return finance.editBudget(auth.current(a.getName()), id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication a, @PathVariable Long id) {
        finance.deleteBudget(auth.current(a.getName()), id);
    }
}
