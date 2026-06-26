package com.expensetracker.repository;

import com.expensetracker.model.Transaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Repository for Transaction entity with advanced filtering and aggregation queries.
 */
@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    /**
     * Find all transactions for a user with optional filters (keyword, category, type, date range).
     */
    @Query("SELECT t FROM Transaction t WHERE t.user.id = :userId " +
           "AND (:keyword IS NULL OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:category IS NULL OR t.category = :category) " +
           "AND (:type IS NULL OR t.transactionType = :type) " +
           "AND (:startDate IS NULL OR t.transactionDate >= :startDate) " +
           "AND (:endDate IS NULL OR t.transactionDate <= :endDate)")
    Page<Transaction> findWithFilters(
            @Param("userId") Long userId,
            @Param("keyword") String keyword,
            @Param("category") Transaction.Category category,
            @Param("type") Transaction.TransactionType type,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            Pageable pageable);

    /**
     * Find all transactions for a user (no pagination — for export).
     */
    @Query("SELECT t FROM Transaction t WHERE t.user.id = :userId ORDER BY t.transactionDate DESC")
    List<Transaction> findAllByUserId(@Param("userId") Long userId);

    /**
     * Get total amount by type for a user.
     */
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
           "WHERE t.user.id = :userId AND t.transactionType = :type")
    BigDecimal sumByUserIdAndType(@Param("userId") Long userId,
                                  @Param("type") Transaction.TransactionType type);

    /**
     * Get total expenses by category for a specific month/year (for budget tracking).
     */
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
           "WHERE t.user.id = :userId " +
           "AND t.transactionType = 'EXPENSE' " +
           "AND t.category = :category " +
           "AND MONTH(t.transactionDate) = :month " +
           "AND YEAR(t.transactionDate) = :year")
    BigDecimal sumExpensesByCategory(@Param("userId") Long userId,
                                      @Param("category") Transaction.Category category,
                                      @Param("month") int month,
                                      @Param("year") int year);

    /**
     * Monthly income vs expense summary for a specific year.
     */
    @Query("SELECT MONTH(t.transactionDate) as month, t.transactionType as type, SUM(t.amount) as total " +
           "FROM Transaction t " +
           "WHERE t.user.id = :userId AND YEAR(t.transactionDate) = :year " +
           "GROUP BY MONTH(t.transactionDate), t.transactionType " +
           "ORDER BY MONTH(t.transactionDate)")
    List<Object[]> getMonthlySummary(@Param("userId") Long userId, @Param("year") int year);

    /**
     * Category-wise expense breakdown for a specific month/year.
     */
    @Query("SELECT t.category, SUM(t.amount) FROM Transaction t " +
           "WHERE t.user.id = :userId " +
           "AND t.transactionType = 'EXPENSE' " +
           "AND MONTH(t.transactionDate) = :month " +
           "AND YEAR(t.transactionDate) = :year " +
           "GROUP BY t.category")
    List<Object[]> getCategoryBreakdown(@Param("userId") Long userId,
                                         @Param("month") int month,
                                         @Param("year") int year);

    /**
     * Recent transactions for dashboard (latest N).
     */
    @Query("SELECT t FROM Transaction t WHERE t.user.id = :userId ORDER BY t.transactionDate DESC, t.createdAt DESC")
    List<Transaction> findRecentByUserId(@Param("userId") Long userId, Pageable pageable);

    /**
     * Monthly totals for income and expenses (for a given month/year).
     */
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM Transaction t " +
           "WHERE t.user.id = :userId AND t.transactionType = :type " +
           "AND MONTH(t.transactionDate) = :month AND YEAR(t.transactionDate) = :year")
    BigDecimal sumByUserMonthYearType(@Param("userId") Long userId,
                                       @Param("type") Transaction.TransactionType type,
                                       @Param("month") int month,
                                       @Param("year") int year);
}
