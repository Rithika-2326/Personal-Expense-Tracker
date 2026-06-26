package com.expensetracker.service;

import com.expensetracker.dto.DashboardDTO;
import com.expensetracker.dto.TransactionDTO;
import com.expensetracker.model.Transaction;
import com.expensetracker.model.User;
import com.expensetracker.repository.BudgetRepository;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Service for building the Dashboard aggregated data.
 */
@Service
@Transactional(readOnly = true)
public class DashboardService {

    @Autowired private TransactionRepository transactionRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private BudgetService budgetService;
    @Autowired private TransactionService transactionService;

    /**
     * Aggregate all dashboard data for a user.
     */
    public DashboardDTO getDashboard(Long userId) {
        LocalDate now = LocalDate.now();
        int month = now.getMonthValue();
        int year = now.getYear();

        // Total income and expense (all time)
        BigDecimal totalIncome = transactionRepository.sumByUserIdAndType(
                userId, Transaction.TransactionType.INCOME);
        BigDecimal totalExpense = transactionRepository.sumByUserIdAndType(
                userId, Transaction.TransactionType.EXPENSE);

        // Monthly figures
        BigDecimal monthlyIncome = transactionRepository.sumByUserMonthYearType(
                userId, Transaction.TransactionType.INCOME, month, year);
        BigDecimal monthlyExpense = transactionRepository.sumByUserMonthYearType(
                userId, Transaction.TransactionType.EXPENSE, month, year);

        // Recent transactions (latest 5)
        List<TransactionDTO> recent = transactionRepository
                .findRecentByUserId(userId, PageRequest.of(0, 5))
                .stream().map(transactionService::toDTO).collect(Collectors.toList());

        // Category breakdown for current month
        Map<String, BigDecimal> categoryExpenses = new LinkedHashMap<>();
        transactionRepository.getCategoryBreakdown(userId, month, year)
                .forEach(row -> categoryExpenses.put(
                        row[0].toString(), (BigDecimal) row[1]));

        // Budget alerts (80%+ categories)
        var budgetAlerts = budgetService.getBudgetAlerts(userId, month, year);
        var allBudgets = budgetService.getBudgets(userId, month, year);

        // User name
        String userName = userRepository.findById(userId)
                .map(User::getName).orElse("User");

        return DashboardDTO.builder()
                .totalIncome(totalIncome)
                .totalExpense(totalExpense)
                .currentBalance(totalIncome.subtract(totalExpense))
                .monthlyIncome(monthlyIncome)
                .monthlyExpense(monthlyExpense)
                .monthlySavings(monthlyIncome.subtract(monthlyExpense))
                .recentTransactions(recent)
                .budgetAlerts(budgetAlerts)
                .budgets(allBudgets)
                .categoryExpenses(categoryExpenses)
                .userName(userName)
                .currentMonth(month)
                .currentYear(year)
                .build();
    }
}
