package com.spendwise.dto;

import com.spendwise.enums.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class Responses {
    private Responses() {}

    public record UserView(Long id, String name, String email) {}

    public record Auth(String token, UserView user) {}

    public record CategoryView(Long id, String name, TransactionType type, String icon, String color) {}

    public record TransactionView(
            Long id,
            BigDecimal amount,
            TransactionType type,
            String description,
            LocalDate transactionDate,
            CategoryView category) {}

    public record BudgetView(
            Long id,
            CategoryView category,
            BigDecimal limitAmount,
            int month,
            int year,
            BigDecimal spent,
            BigDecimal remaining,
            BigDecimal percent) {}

    public record MonthlyTrend(
            int month,
            int year,
            String label,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal net) {}

    public record CategoryBreakdown(
            Long categoryId,
            String categoryName,
            String color,
            BigDecimal amount,
            BigDecimal percentage) {}

    public record Summary(
            BigDecimal balance,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal savingsRate,
            List<TransactionView> recentTransactions,
            List<BudgetView> budgets,
            List<MonthlyTrend> monthlyTrends,
            List<CategoryBreakdown> categoryBreakdown) {}
}
