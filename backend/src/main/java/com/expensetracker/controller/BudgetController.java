package com.expensetracker.controller;

import com.expensetracker.dto.BudgetDTO;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.BudgetService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

/**
 * REST controller for Budget management including alerts.
 */
@RestController
@RequestMapping("/api/budgets")
@CrossOrigin(origins = "*")
public class BudgetController {

    @Autowired private BudgetService budgetService;
    @Autowired private UserRepository userRepository;

    /**
     * GET /api/budgets?month=6&year=2024
     * List budgets for a specific month/year with spending data.
     */
    @GetMapping
    public ResponseEntity<List<BudgetDTO>> getBudgets(
            Authentication auth,
            @RequestParam(defaultValue = "0") int month,
            @RequestParam(defaultValue = "0") int year) {

        Long userId = getUserId(auth);
        LocalDate now = LocalDate.now();
        int m = month == 0 ? now.getMonthValue() : month;
        int y = year == 0 ? now.getYear() : year;

        return ResponseEntity.ok(budgetService.getBudgets(userId, m, y));
    }

    /**
     * GET /api/budgets/all
     * Get all budgets for user (all months).
     */
    @GetMapping("/all")
    public ResponseEntity<List<BudgetDTO>> getAllBudgets(Authentication auth) {
        return ResponseEntity.ok(budgetService.getAllBudgets(getUserId(auth)));
    }

    /**
     * GET /api/budgets/alerts?month=6&year=2024
     * Get budgets that have exceeded 80% threshold.
     */
    @GetMapping("/alerts")
    public ResponseEntity<List<BudgetDTO>> getAlerts(
            Authentication auth,
            @RequestParam(defaultValue = "0") int month,
            @RequestParam(defaultValue = "0") int year) {

        Long userId = getUserId(auth);
        LocalDate now = LocalDate.now();
        int m = month == 0 ? now.getMonthValue() : month;
        int y = year == 0 ? now.getYear() : year;

        return ResponseEntity.ok(budgetService.getBudgetAlerts(userId, m, y));
    }

    /**
     * POST /api/budgets
     * Create a new budget.
     */
    @PostMapping
    public ResponseEntity<BudgetDTO> create(
            @Valid @RequestBody BudgetDTO dto, Authentication auth) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(budgetService.create(dto, getUserId(auth)));
    }

    /**
     * PUT /api/budgets/{id}
     * Update budget amount.
     */
    @PutMapping("/{id}")
    public ResponseEntity<BudgetDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody BudgetDTO dto,
            Authentication auth) {
        return ResponseEntity.ok(budgetService.update(id, dto, getUserId(auth)));
    }

    /**
     * DELETE /api/budgets/{id}
     * Delete a budget.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        budgetService.delete(id, getUserId(auth));
        return ResponseEntity.noContent().build();
    }

    // ---- Helper ----
    private Long getUserId(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found")).getId();
    }
}
