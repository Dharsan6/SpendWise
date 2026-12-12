package com.spendwise.controller;

import com.spendwise.dto.Requests;
import com.spendwise.dto.Responses;
import com.spendwise.entity.User;
import com.spendwise.enums.TransactionType;
import com.spendwise.service.AuthService;
import com.spendwise.service.FinanceService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.io.PrintWriter;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    private final FinanceService finance;
    private final AuthService auth;

    public TransactionController(FinanceService finance, AuthService auth) {
        this.finance = finance;
        this.auth = auth;
    }

    private User user(Authentication a) {
        return auth.current(a.getName());
    }

    @GetMapping
    public List<Responses.TransactionView> list(
            Authentication a,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) String q,
            @RequestParam(required = false, defaultValue = "date_desc") String sort) {
        return finance.transactions(user(a), type, categoryId, from, to, q, sort);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Responses.TransactionView add(Authentication a, @Valid @RequestBody Requests.TransactionInput r) {
        return finance.addTransaction(user(a), r);
    }

    @PutMapping("/{id}")
    public Responses.TransactionView edit(
            Authentication a,
            @PathVariable Long id,
            @Valid @RequestBody Requests.TransactionInput r) {
        return finance.editTransaction(user(a), id, r);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication a, @PathVariable Long id) {
        finance.deleteTransaction(user(a), id);
    }

    @GetMapping("/export")
    public void export(
            Authentication a,
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) String q,
            @RequestParam(required = false, defaultValue = "date_desc") String sort,
            HttpServletResponse res) throws IOException {
        res.setContentType("text/csv; charset=UTF-8");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Content-Disposition", "attachment; filename=\"spendwise-transactions.csv\"");
        PrintWriter writer = res.getWriter();
        writer.println("Date,Type,Category,Description,Amount");
        for (var t : finance.transactions(user(a), type, categoryId, from, to, q, sort)) {
            writer.printf("%s,%s,%s,%s,%s%n",
                    t.transactionDate(),
                    t.type(),
                    csvField(t.category().name()),
                    csvField(t.description()),
                    t.amount());
        }
    }

    private String csvField(String raw) {
        if (raw == null) {
            return "\"\"";
        }
        String sanitized = raw.replace("\r", " ").replace("\n", " ");
        if (!sanitized.isEmpty() && "=+-@\t\r".indexOf(sanitized.charAt(0)) >= 0) {
            sanitized = "'" + sanitized;
        }
        return "\"" + sanitized.replace("\"", "\"\"") + "\"";
    }
}
