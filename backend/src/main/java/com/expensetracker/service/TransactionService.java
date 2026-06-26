package com.expensetracker.service;

import com.expensetracker.dto.TransactionDTO;
import com.expensetracker.exception.ResourceNotFoundException;
import com.expensetracker.model.Transaction;
import com.expensetracker.model.User;
import com.expensetracker.repository.TransactionRepository;
import com.expensetracker.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Service layer for Transaction CRUD, filtering, sorting, and pagination.
 */
@Service
@Transactional
public class TransactionService {

    @Autowired private TransactionRepository transactionRepository;
    @Autowired private UserRepository userRepository;

    /**
     * Get paginated/filtered transactions for a user.
     */
    public Page<TransactionDTO> getTransactions(Long userId, String keyword,
            Transaction.Category category, Transaction.TransactionType type,
            LocalDate startDate, LocalDate endDate,
            int page, int size, String sortBy, String sortDir) {

        Sort sort = sortDir.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(page, size, sort);

        return transactionRepository.findWithFilters(
                userId, keyword, category, type, startDate, endDate, pageable)
                .map(this::toDTO);
    }

    /**
     * Get a single transaction by ID (validates ownership).
     */
    public TransactionDTO getById(Long id, Long userId) {
        Transaction t = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction", "id", id));
        if (!t.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to this transaction.");
        }
        return toDTO(t);
    }

    /**
     * Create a new transaction.
     */
    public TransactionDTO create(TransactionDTO dto, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Transaction transaction = Transaction.builder()
                .user(user)
                .amount(dto.getAmount())
                .transactionType(dto.getTransactionType())
                .category(dto.getCategory())
                .description(dto.getDescription())
                .transactionDate(dto.getTransactionDate())
                .build();

        return toDTO(transactionRepository.save(transaction));
    }

    /**
     * Update an existing transaction (ownership validated).
     */
    public TransactionDTO update(Long id, TransactionDTO dto, Long userId) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction", "id", id));

        if (!transaction.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to this transaction.");
        }

        transaction.setAmount(dto.getAmount());
        transaction.setTransactionType(dto.getTransactionType());
        transaction.setCategory(dto.getCategory());
        transaction.setDescription(dto.getDescription());
        transaction.setTransactionDate(dto.getTransactionDate());

        return toDTO(transactionRepository.save(transaction));
    }

    /**
     * Delete a transaction (ownership validated).
     */
    public void delete(Long id, Long userId) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction", "id", id));

        if (!transaction.getUser().getId().equals(userId)) {
            throw new IllegalArgumentException("Access denied to this transaction.");
        }

        transactionRepository.delete(transaction);
    }

    /**
     * Get all transactions for export (CSV/Excel).
     */
    public List<TransactionDTO> getAllForExport(Long userId) {
        return transactionRepository.findAllByUserId(userId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    // ---- Mapper ----
    public TransactionDTO toDTO(Transaction t) {
        return TransactionDTO.builder()
                .id(t.getId())
                .amount(t.getAmount())
                .transactionType(t.getTransactionType())
                .category(t.getCategory())
                .description(t.getDescription())
                .transactionDate(t.getTransactionDate())
                .userId(t.getUser().getId())
                .createdAt(t.getCreatedAt())
                .build();
    }
}
