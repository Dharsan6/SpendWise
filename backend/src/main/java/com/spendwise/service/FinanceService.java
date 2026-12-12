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
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class FinanceService {

    private final CategoryRepository cats;
    private final TransactionRepository txs;
    private final BudgetRepository budgets;

    public FinanceService(CategoryRepository cats, TransactionRepository txs, BudgetRepository budgets) {
        this.cats = cats;
        this.txs = txs;
        this.budgets = budgets;
    }

    private Responses.CategoryView cv(Category c) {
        return new Responses.CategoryView(c.getId(), c.getName(), c.getType(), c.getIcon(), c.getColor());
    }

    private Responses.TransactionView tv(Transaction t) {
        return new Responses.TransactionView(
                t.getId(),
                t.getAmount(),
                t.getType(),
                t.getDescription(),
                t.getTransactionDate(),
                cv(t.getCategory()));
    }

    @Transactional(readOnly = true)
    public List<Responses.CategoryView> categories(User user) {
        return cats.findByUserOrderByTypeAscNameAsc(user).stream().map(this::cv).toList();
    }

    @Transactional
    public Responses.CategoryView addCategory(User user, Requests.CategoryInput r) {
        String name = r.name().trim();
        if (cats.existsByUserAndNameIgnoreCaseAndType(user, name, r.type())) {
            throw new ApiException(HttpStatus.CONFLICT, "That category already exists");
        }
        Category c = new Category();
        c.setUser(user);
        c.setName(name);
        c.setType(r.type());
        c.setIcon(r.icon() == null || r.icon().isBlank() ? "Circle" : r.icon().trim());
        c.setColor(r.color() == null || r.color().isBlank()
                ? (r.type() == TransactionType.INCOME ? "#059669" : "#dc2626")
                : r.color());
        return cv(cats.save(c));
    }

    @Transactional
    public Responses.CategoryView editCategory(User user, Long id, Requests.CategoryInput r) {
        Category c = cat(user, id);
        String name = r.name().trim();
        if (cats.existsByUserAndNameIgnoreCaseAndType(user, name, r.type())
                && (!c.getName().equalsIgnoreCase(name) || c.getType() != r.type())) {
            throw new ApiException(HttpStatus.CONFLICT, "That category already exists");
        }
        if (c.getType() != r.type() && (txs.countByCategory(c) > 0 || budgets.countByCategory(c) > 0)) {
            throw new ApiException(HttpStatus.CONFLICT, "Cannot change type of a category already in use");
        }
        c.setName(name);
        c.setType(r.type());
        if (r.icon() != null && !r.icon().isBlank()) {
            c.setIcon(r.icon().trim());
        }
        if (r.color() != null && !r.color().isBlank()) {
            c.setColor(r.color());
        }
        return cv(cats.save(c));
    }

    @Transactional
    public void deleteCategory(User user, Long id) {
        Category c = cat(user, id);
        if (txs.countByCategory(c) > 0 || budgets.countByCategory(c) > 0) {
            throw new ApiException(HttpStatus.CONFLICT, "Categories used by transactions or budgets cannot be deleted");
        }
        cats.delete(c);
    }

    private Category cat(User user, Long id) {
        return cats.findByIdAndUser(id, user)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    @Transactional(readOnly = true)
    public List<Responses.TransactionView> transactions(
            User user,
            TransactionType type,
            Long categoryId,
            LocalDate from,
            LocalDate to,
            String q,
            String sortParam) {
        Sort sort = resolveSort(sortParam);
        String query = (q == null || q.isBlank()) ? null : q.trim();
        return txs.filter(user, type, categoryId, from, to, query, sort).stream()
                .map(this::tv)
                .toList();
    }

    private Sort resolveSort(String sortParam) {
        if (sortParam == null) {
            return Sort.by(Sort.Order.desc("transactionDate"), Sort.Order.desc("id"));
        }
        return switch (sortParam) {
            case "date_asc" -> Sort.by(Sort.Order.asc("transactionDate"), Sort.Order.asc("id"));
            case "amount_desc" -> Sort.by(Sort.Order.desc("amount"), Sort.Order.desc("transactionDate"), Sort.Order.desc("id"));
            case "amount_asc" -> Sort.by(Sort.Order.asc("amount"), Sort.Order.desc("transactionDate"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("transactionDate"), Sort.Order.desc("id"));
        };
    }

    @Transactional
    public Responses.TransactionView addTransaction(User user, Requests.TransactionInput r) {
        Category c = cat(user, r.categoryId());
        if (c.getType() != r.type()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Transaction type must match category type");
        }
        Transaction t = new Transaction();
        t.setUser(user);
        t.setCategory(c);
        t.setAmount(r.amount().setScale(2, RoundingMode.HALF_UP));
        t.setType(r.type());
        t.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        t.setTransactionDate(r.transactionDate());
        return tv(txs.save(t));
    }

    @Transactional
    public Responses.TransactionView editTransaction(User user, Long id, Requests.TransactionInput r) {
        Transaction t = txs.findByIdAndUser(id, user)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Transaction not found"));
        Category c = cat(user, r.categoryId());
        if (c.getType() != r.type()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Transaction type must match category type");
        }
        t.setCategory(c);
        t.setAmount(r.amount().setScale(2, RoundingMode.HALF_UP));
        t.setType(r.type());
        t.setDescription(r.description() == null || r.description().isBlank() ? null : r.description().trim());
        t.setTransactionDate(r.transactionDate());
        return tv(txs.save(t));
    }

    @Transactional
    public void deleteTransaction(User user, Long id) {
        Transaction t = txs.findByIdAndUser(id, user)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Transaction not found"));
        txs.delete(t);
    }

    private LocalDate first(int month, int year) {
        return LocalDate.of(year, month, 1);
    }

    private BigDecimal total(User user, TransactionType type, int month, int year) {
        LocalDate start = first(month, year);
        return txs.total(user, type, start, start.withDayOfMonth(start.lengthOfMonth()));
    }

    @Transactional(readOnly = true)
    public List<Responses.BudgetView> budgets(User user, int month, int year) {
        LocalDate start = first(month, year);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());
        return budgets.findByUserAndMonthAndYear(user, month, year).stream()
                .map(b -> toBudgetView(user, b, start, end))
                .toList();
    }

    private Responses.BudgetView toBudgetView(User user, Budget b, LocalDate start, LocalDate end) {
        BigDecimal spent = txs.categoryExpense(user, b.getCategory().getId(), start, end);
        BigDecimal remaining = b.getLimitAmount().subtract(spent);
        BigDecimal percent = b.getLimitAmount().signum() == 0
                ? BigDecimal.ZERO
                : spent.multiply(BigDecimal.valueOf(100)).divide(b.getLimitAmount(), 2, RoundingMode.HALF_UP);
        return new Responses.BudgetView(
                b.getId(),
                cv(b.getCategory()),
                b.getLimitAmount(),
                b.getMonth(),
                b.getYear(),
                spent,
                remaining,
                percent);
    }

    @Transactional
    public Responses.BudgetView addBudget(User user, Requests.BudgetInput r) {
        Category c = cat(user, r.categoryId());
        if (c.getType() != TransactionType.EXPENSE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Budgets require an expense category");
        }
        if (budgets.existsByUserAndCategoryAndMonthAndYear(user, c, r.month(), r.year())) {
            throw new ApiException(HttpStatus.CONFLICT, "A budget already exists for this category and month");
        }
        Budget b = new Budget();
        b.setUser(user);
        b.setCategory(c);
        b.setLimitAmount(r.limitAmount().setScale(2, RoundingMode.HALF_UP));
        b.setMonth(r.month());
        b.setYear(r.year());
        budgets.save(b);
        LocalDate start = first(r.month(), r.year());
        return toBudgetView(user, b, start, start.withDayOfMonth(start.lengthOfMonth()));
    }

    @Transactional
    public Responses.BudgetView editBudget(User user, Long id, Requests.BudgetInput r) {
        Budget b = budgets.findByIdAndUser(id, user)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Budget not found"));
        Category c = cat(user, r.categoryId());
        if (c.getType() != TransactionType.EXPENSE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Budgets require an expense category");
        }
        if (budgets.existsByUserAndCategoryAndMonthAndYearAndIdNot(user, c, r.month(), r.year(), id)) {
            throw new ApiException(HttpStatus.CONFLICT, "A budget already exists for this category and month");
        }
        b.setCategory(c);
        b.setLimitAmount(r.limitAmount().setScale(2, RoundingMode.HALF_UP));
        b.setMonth(r.month());
        b.setYear(r.year());
        budgets.save(b);
        LocalDate start = first(r.month(), r.year());
        return toBudgetView(user, b, start, start.withDayOfMonth(start.lengthOfMonth()));
    }

    @Transactional
    public void deleteBudget(User user, Long id) {
        Budget b = budgets.findByIdAndUser(id, user)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Budget not found"));
        budgets.delete(b);
    }

    @Transactional(readOnly = true)
    public Responses.Summary summary(User user, int month, int year) {
        BigDecimal income = total(user, TransactionType.INCOME, month, year);
        BigDecimal expense = total(user, TransactionType.EXPENSE, month, year);
        BigDecimal allIncome = txs.totalAllTime(user, TransactionType.INCOME);
        BigDecimal allExpense = txs.totalAllTime(user, TransactionType.EXPENSE);
        BigDecimal rate = income.signum() == 0
                ? BigDecimal.ZERO
                : income.subtract(expense)
                        .multiply(BigDecimal.valueOf(100))
                        .divide(income, 2, RoundingMode.HALF_UP);

        List<Responses.TransactionView> recent = transactions(user, null, null, null, null, null, "date_desc")
                .stream()
                .limit(6)
                .toList();

        List<Responses.BudgetView> budgetList = budgets(user, month, year);
        List<Responses.MonthlyTrend> trends = monthlyTrends(user, month, year, 6);
        List<Responses.CategoryBreakdown> breakdown = categoryBreakdown(user, month, year, expense);

        return new Responses.Summary(
                allIncome.subtract(allExpense),
                income,
                expense,
                rate,
                recent,
                budgetList,
                trends,
                breakdown);
    }

    private List<Responses.MonthlyTrend> monthlyTrends(User user, int endMonth, int endYear, int count) {
        YearMonth anchor = YearMonth.of(endYear, endMonth);
        List<Responses.MonthlyTrend> list = new ArrayList<>();
        for (int i = count - 1; i >= 0; i--) {
            YearMonth ym = anchor.minusMonths(i);
            BigDecimal mIncome = total(user, TransactionType.INCOME, ym.getMonthValue(), ym.getYear());
            BigDecimal mExpense = total(user, TransactionType.EXPENSE, ym.getMonthValue(), ym.getYear());
            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.valueOf(ym.getYear()).substring(2);
            list.add(new Responses.MonthlyTrend(
                    ym.getMonthValue(),
                    ym.getYear(),
                    label,
                    mIncome,
                    mExpense,
                    mIncome.subtract(mExpense)));
        }
        return list;
    }

    private List<Responses.CategoryBreakdown> categoryBreakdown(User user, int month, int year, BigDecimal totalExpense) {
        LocalDate start = first(month, year);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());
        List<Object[]> rows = txs.expenseBreakdown(user, start, end);
        List<Responses.CategoryBreakdown> result = new ArrayList<>();
        for (Object[] row : rows) {
            Long catId = ((Number) row[0]).longValue();
            String catName = (String) row[1];
            String color = (String) row[2];
            BigDecimal amount = row[3] instanceof BigDecimal bd
                    ? bd
                    : (row[3] == null ? BigDecimal.ZERO : new BigDecimal(row[3].toString()));
            BigDecimal pct = totalExpense.signum() == 0
                    ? BigDecimal.ZERO
                    : amount.multiply(BigDecimal.valueOf(100)).divide(totalExpense, 2, RoundingMode.HALF_UP);
            result.add(new Responses.CategoryBreakdown(catId, catName, color, amount, pct));
        }
        return result;
    }
}
