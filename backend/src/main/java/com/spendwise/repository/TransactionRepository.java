package com.spendwise.repository;

import com.spendwise.entity.Category;
import com.spendwise.entity.Transaction;
import com.spendwise.entity.User;
import com.spendwise.enums.TransactionType;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    @Query("""
            select t from Transaction t
            join fetch t.category
            where t.user = :u
              and (:type is null or t.type = :type)
              and (:categoryId is null or t.category.id = :categoryId)
              and (:from is null or t.transactionDate >= :from)
              and (:to is null or t.transactionDate <= :to)
              and (:q is null
                   or lower(coalesce(t.description, '')) like lower(concat('%', :q, '%'))
                   or lower(t.category.name) like lower(concat('%', :q, '%')))
            """)
    List<Transaction> filter(
            @Param("u") User user,
            @Param("type") TransactionType type,
            @Param("categoryId") Long categoryId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            @Param("q") String q,
            Sort sort);

    Optional<Transaction> findByIdAndUser(Long id, User user);

    @Query("select coalesce(sum(t.amount), 0) from Transaction t where t.user = :u and t.type = :type and t.transactionDate between :from and :to")
    BigDecimal total(@Param("u") User user, @Param("type") TransactionType type, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("select coalesce(sum(t.amount), 0) from Transaction t where t.user = :u and t.type = :type")
    BigDecimal totalAllTime(@Param("u") User user, @Param("type") TransactionType type);

    @Query("select coalesce(sum(t.amount), 0) from Transaction t where t.user = :u and t.category.id = :categoryId and t.type = 'EXPENSE' and t.transactionDate between :from and :to")
    BigDecimal categoryExpense(@Param("u") User user, @Param("categoryId") Long categoryId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            select t.category.id, t.category.name, t.category.color, sum(t.amount)
            from Transaction t
            where t.user = :u and t.type = 'EXPENSE' and t.transactionDate between :from and :to
            group by t.category.id, t.category.name, t.category.color
            order by sum(t.amount) desc
            """)
    List<Object[]> expenseBreakdown(@Param("u") User user, @Param("from") LocalDate from, @Param("to") LocalDate to);

    long countByCategory(Category category);
}
