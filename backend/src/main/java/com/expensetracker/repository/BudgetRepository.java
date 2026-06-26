package com.expensetracker.repository;

import com.expensetracker.model.Budget;
import com.expensetracker.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository for Budget entity data access.
 */
@Repository
public interface BudgetRepository extends JpaRepository<Budget, Long> {

    /**
     * Find all budgets for a user in a specific month/year.
     */
    List<Budget> findByUserIdAndMonthAndYear(Long userId, Integer month, Integer year);

    /**
     * Find all budgets for a user.
     */
    List<Budget> findByUserId(Long userId);

    /**
     * Find a specific budget for a user, category, month, and year.
     */
    Optional<Budget> findByUserIdAndCategoryAndMonthAndYear(
            Long userId,
            Transaction.Category category,
            Integer month,
            Integer year);

    /**
     * Delete all budgets for a user in a specific month/year (reset monthly budgets).
     */
    @Query("DELETE FROM Budget b WHERE b.user.id = :userId AND b.month = :month AND b.year = :year")
    void deleteByUserIdAndMonthAndYear(@Param("userId") Long userId,
                                        @Param("month") int month,
                                        @Param("year") int year);
}
