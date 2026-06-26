package com.expensetracker.controller;

import com.expensetracker.dto.TransactionDTO;
import com.expensetracker.model.Transaction;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.TransactionService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

/**
 * REST controller for Transaction CRUD with filtering, sorting, and pagination.
 * All endpoints require JWT authentication.
 */
@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "*")
public class TransactionController {

    @Autowired private TransactionService transactionService;
    @Autowired private UserRepository userRepository;

    /**
     * GET /api/transactions
     * List transactions with optional filters and pagination.
     */
    @GetMapping
    public ResponseEntity<Page<TransactionDTO>> getTransactions(
            Authentication auth,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Transaction.Category category,
            @RequestParam(required = false) Transaction.TransactionType type,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "transactionDate") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir) {

        Long userId = getUserId(auth);
        return ResponseEntity.ok(transactionService.getTransactions(
                userId, keyword, category, type, startDate, endDate, page, size, sortBy, sortDir));
    }

    /**
     * GET /api/transactions/{id}
     * Get a single transaction by ID.
     */
    @GetMapping("/{id}")
    public ResponseEntity<TransactionDTO> getById(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(transactionService.getById(id, getUserId(auth)));
    }

    /**
     * POST /api/transactions
     * Create a new transaction.
     */
    @PostMapping
    public ResponseEntity<TransactionDTO> create(
            @Valid @RequestBody TransactionDTO dto, Authentication auth) {
        TransactionDTO created = transactionService.create(dto, getUserId(auth));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    /**
     * PUT /api/transactions/{id}
     * Update an existing transaction.
     */
    @PutMapping("/{id}")
    public ResponseEntity<TransactionDTO> update(
            @PathVariable Long id,
            @Valid @RequestBody TransactionDTO dto,
            Authentication auth) {
        return ResponseEntity.ok(transactionService.update(id, dto, getUserId(auth)));
    }

    /**
     * DELETE /api/transactions/{id}
     * Delete a transaction.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, Authentication auth) {
        transactionService.delete(id, getUserId(auth));
        return ResponseEntity.noContent().build();
    }

    // ---- Helper ----
    private Long getUserId(Authentication auth) {
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"))
                .getId();
    }
}
