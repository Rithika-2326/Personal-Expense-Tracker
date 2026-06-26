package com.expensetracker.controller;

import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for user profile management.
 */
@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired private UserService userService;
    @Autowired private UserRepository userRepository;

    /**
     * GET /api/users/profile
     * Get current user's profile.
     */
    @GetMapping("/profile")
    public ResponseEntity<UserService.UserProfileDTO> getProfile(Authentication auth) {
        return ResponseEntity.ok(userService.getProfile(getUserId(auth)));
    }

    /**
     * PUT /api/users/profile
     * Update current user's profile (name, phone, currency).
     */
    @PutMapping("/profile")
    public ResponseEntity<UserService.UserProfileDTO> updateProfile(
            @RequestBody UserService.UserProfileDTO dto,
            Authentication auth) {
        return ResponseEntity.ok(userService.updateProfile(getUserId(auth), dto));
    }

    /**
     * POST /api/users/change-password
     * Change current user's password (requires old password).
     */
    @PostMapping("/change-password")
    public ResponseEntity<String> changePassword(
            @RequestBody UserService.ChangePasswordRequest request,
            Authentication auth) {
        userService.changePassword(getUserId(auth), request);
        return ResponseEntity.ok("Password changed successfully.");
    }

    // ---- Helper ----
    private Long getUserId(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found")).getId();
    }
}
