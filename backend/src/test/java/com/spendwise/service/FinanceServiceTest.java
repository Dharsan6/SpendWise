package com.spendwise.service;

import com.spendwise.dto.Requests;
import com.spendwise.dto.Responses;
import com.spendwise.entity.Budget;
import com.spendwise.entity.Category;
import com.spendwise.entity.Transaction;
import com.spendwise.entity.User;
import com.spendwise.enums.TransactionType;
import com.spendwise.exception.ApiException;
import com.spendwise.repository.BudgetRepository;
import com.spendwise.repository.CategoryRepository;
import com.spendwise.repository.TransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FinanceServiceTest {

    @Mock
    private CategoryRepository cats;
    @Mock
    private TransactionRepository txs;
    @Mock
    private BudgetRepository budgets;

    private FinanceService service;
    private User user;
    private Category food;
    private Category salary;

    @BeforeEach
    void setUp() {
        service = new FinanceService(cats, txs, budgets);
        user = new User();
        user.setName("Alice");
        user.setEmail("alice@example.com");

        food = new Category();
        food.setUser(user);
        food.setName("Food");
        food.setType(TransactionType.EXPENSE);
        food.setColor("#dc2626");

        salary = new Category();
        salary.setUser(user);
        salary.setName("Salary");
        salary.setType(TransactionType.INCOME);
        salary.setColor("#059669");
    }

    @Test
    void deleteReferencedCategoryIsBlocked() {
        when(cats.findByIdAndUser(1L, user)).thenReturn(Optional.of(food));
        when(txs.countByCategory(food)).thenReturn(2L);

        ApiException ex = assertThrows(ApiException.class, () -> service.deleteCategory(user, 1L));
        assertEquals(HttpStatus.CONFLICT, ex.status);
        verify(cats, never()).delete(any());
    }

    @Test
    void addTransactionRejectsMismatchedCategoryType() {
        when(cats.findByIdAndUser(1L, user)).thenReturn(Optional.of(food));

        ApiException ex = assertThrows(ApiException.class, () -> service.addTransaction(
                user,
                new Requests.TransactionInput(new BigDecimal("100.00"), 1L, TransactionType.INCOME, "Bonus", LocalDate.now())));
        assertEquals(HttpStatus.BAD_REQUEST, ex.status);
    }

    @Test
    void editTransactionRespectsUserOwnership() {
        when(txs.findByIdAndUser(99L, user)).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> service.editTransaction(
                user,
                99L,
                new Requests.TransactionInput(new BigDecimal("50.00"), 1L, TransactionType.EXPENSE, "Lunch", LocalDate.now())));
        assertEquals(HttpStatus.NOT_FOUND, ex.status);
    }

    @Test
    void budgetCalculationsUseBigDecimalAndReportExceededPercent() {
        Budget budget = new Budget();
        budget.setUser(user);
        budget.setCategory(food);
        budget.setLimitAmount(new BigDecimal("1000.00"));
        budget.setMonth(12);
        budget.setYear(2026);

        when(budgets.findByUserAndMonthAndYear(user, 12, 2026)).thenReturn(List.of(budget));
        when(txs.categoryExpense(eq(user), any(), any(), any())).thenReturn(new BigDecimal("1250.00"));

        List<Responses.BudgetView> list = service.budgets(user, 12, 2026);
        assertEquals(1, list.size());
        assertEquals(new BigDecimal("1250.00"), list.get(0).spent());
        assertEquals(new BigDecimal("-250.00"), list.get(0).remaining());
        assertEquals(new BigDecimal("125.00"), list.get(0).percent());
    }

    @Test
    void summaryComputesSavingsRateTrendsAndBreakdown() {
        when(txs.total(eq(user), eq(TransactionType.INCOME), any(), any())).thenReturn(new BigDecimal("10000.00"));
        when(txs.total(eq(user), eq(TransactionType.EXPENSE), any(), any())).thenReturn(new BigDecimal("2500.00"));
        when(txs.totalAllTime(user, TransactionType.INCOME)).thenReturn(new BigDecimal("20000.00"));
        when(txs.totalAllTime(user, TransactionType.EXPENSE)).thenReturn(new BigDecimal("5000.00"));
        when(txs.filter(eq(user), isNull(), isNull(), isNull(), isNull(), isNull(), any(Sort.class)))
                .thenReturn(List.<Transaction>of());
        when(budgets.findByUserAndMonthAndYear(user, 12, 2026)).thenReturn(List.of());
        when(txs.expenseBreakdown(eq(user), any(), any()))
                .thenReturn(List.<Object[]>of(new Object[]{1L, "Food", "#dc2626", new BigDecimal("2500.00")}));

        Responses.Summary summary = service.summary(user, 12, 2026);

        assertEquals(new BigDecimal("15000.00"), summary.balance());
        assertEquals(new BigDecimal("75.00"), summary.savingsRate());
        assertEquals(6, summary.monthlyTrends().size());
        assertEquals(1, summary.categoryBreakdown().size());
        assertEquals(new BigDecimal("100.00"), summary.categoryBreakdown().get(0).percentage());
    }
}
