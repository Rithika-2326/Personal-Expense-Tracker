package com.expensetracker.repository;

import com.expensetracker.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Repository for User entity data access operations.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    /**
     * Find a user by their email address.
     * Used during authentication.
     */
    Optional<User> findByEmail(String email);

    /**
     * Check if a user exists with the given email.
     * Used during registration to prevent duplicates.
     */
    boolean existsByEmail(String email);
}
