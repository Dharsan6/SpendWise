package com.spendwise.repository;

import com.spendwise.entity.Budget;
import com.spendwise.entity.Category;
import com.spendwise.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    @Query("select b from Budget b join fetch b.category where b.user = :user and b.month = :month and b.year = :year")
    List<Budget> findByUserAndMonthAndYear(@Param("user") User user, @Param("month") int month, @Param("year") int year);

    Optional<Budget> findByIdAndUser(Long id, User user);

    boolean existsByUserAndCategoryAndMonthAndYear(User user, Category category, int month, int year);

    boolean existsByUserAndCategoryAndMonthAndYearAndIdNot(User user, Category category, int month, int year, Long id);

    long countByCategory(Category category);
}
