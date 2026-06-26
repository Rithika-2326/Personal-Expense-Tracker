package com.expensetracker.service;

import com.expensetracker.dto.BudgetDTO;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Budget;
import com.expensetracker.model.Transaction;
import com.expensetracker.model.User;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service layer for Budget management including alert calculation.
 */
@Service
@Transactional
public class BudgetService {

    @Autowired private BudgetRepository budgetRepository;
    @Autowired private TransactionRepository transactionRepository;
    @Autowired private UserRepository userRepository;

    /**
     * Get all budgets with spending status for a user in a given month/year.
     */
    public List<BudgetDTO> getBudgets(Long userId, int month, int year) {
        return budgetRepository.findByUserIdAndMonthAndYear(userId, month, year)
                .stream()
                .map(b -> enrichWithSpending(b, userId))
                .collect(Collectors.toList());
    }

    /**
     * Get ALL budgets for a user (all months).
     */
    public List<BudgetDTO> getAllBudgets(Long userId) {
        return budgetRepository.findByUserId(userId)
                .stream()
                .map(b -> enrichWithSpending(b, userId))
                .collect(Collectors.toList());
    }

    /**
     * Create a new budget for a category/month/year.
     */
    public BudgetDTO create(BudgetDTO dto, Long userId) {
        // Check for duplicate
        budgetRepository.findByUserIdAndCategoryAndMonthAndYear(
                userId, dto.getCategory(), dto.getMonth(), dto.getYear())
                .ifPresent(b -> {
                    throw new IllegalArgumentException(
                            "Budget already exists for " + dto.getCategory() +
                            " in " + dto.getMonth() + "/" + dto.getYear());
                });

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Budget budget = Budget.builder()
                .user(user)
                .category(dto.getCategory())
                .budgetAmount(dto.getBudgetAmount())
                .month(dto.getMonth())
                .year(dto.getYear())
                .build();

        return enrichWithSpending(budgetRepository.save(budget), userId);
    }

    /**
     * Update budget amount.
     */
    public BudgetDTO update(Long id, BudgetDTO dto, Long userId) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Budget", "id", id));

        if (!budget.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to this budget.");
        }

        budget.setBudgetAmount(dto.getBudgetAmount());
        return enrichWithSpending(budgetRepository.save(budget), userId);
    }

    /**
     * Delete a budget.
     */
    public void delete(Long id, Long userId) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Budget", "id", id));

        if (!budget.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to this budget.");
        }

        budgetRepository.delete(budget);
    }

    /**
     * Get budgets that have exceeded 80% threshold (for alerts).
     */
    public List<BudgetDTO> getBudgetAlerts(Long userId, int month, int year) {
        return getBudgets(userId, month, year).stream()
                .filter(b -> b.getPercentageUsed() != null && b.getPercentageUsed() >= 80.0)
                .collect(Collectors.toList());
    }

    // ---- Private helpers ----

    /**
     * Enrich a Budget entity with real spending data and alert status.
     */
    private BudgetDTO enrichWithSpending(Budget budget, Long userId) {
        BigDecimal spent = transactionRepository.sumExpensesByCategory(
                userId, budget.getCategory(), budget.getMonth(), budget.getYear());

        BigDecimal remaining = budget.getBudgetAmount().subtract(spent);
        double percentage = spent.divide(budget.getBudgetAmount(), 4, RoundingMode.HALF_UP)
                .multiply(BigDecimal.valueOf(100)).doubleValue();

        String alertStatus;
        if (percentage >= 100.0) {
            alertStatus = "CRITICAL";
        } else if (percentage >= 80.0) {
            alertStatus = "WARNING";
        } else {
            alertStatus = "NORMAL";
        }

        return BudgetDTO.builder()
                .id(budget.getId())
                .category(budget.getCategory())
                .budgetAmount(budget.getBudgetAmount())
                .month(budget.getMonth())
                .year(budget.getYear())
                .spentAmount(spent)
                .remainingAmount(remaining)
                .percentageUsed(Math.round(percentage * 100.0) / 100.0)
                .alertStatus(alertStatus)
                .createdAt(budget.getCreatedAt())
                .build();
    }
}
