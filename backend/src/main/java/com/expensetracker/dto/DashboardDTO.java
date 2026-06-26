package com.expensetracker.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * DTO for the main Dashboard endpoint — aggregates all key metrics.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardDTO {

    // Summary cards
    private BigDecimal totalIncome;
    private BigDecimal totalExpense;
    private BigDecimal currentBalance;

    // Month-specific
    private BigDecimal monthlyIncome;
    private BigDecimal monthlyExpense;
    private BigDecimal monthlySavings;

    // Recent transactions (last 5)
    private List<TransactionDTO> recentTransactions;

    // Budget alerts (categories exceeding 80%+)
    private List<BudgetDTO> budgetAlerts;

    // Budget overview for current month
    private List<BudgetDTO> budgets;

    // Category breakdown (for mini pie chart)
    private Map<String, BigDecimal> categoryExpenses;

    // User info
    private String userName;
    private int currentMonth;
    private int currentYear;
}
