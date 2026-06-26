package com.expensetracker.controller;

import com.expensetracker.dto.DashboardDTO;
import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller for the Dashboard summary data.
 */
@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "*")
public class DashboardController {

    @Autowired private DashboardService dashboardService;
    @Autowired private UserRepository userRepository;

    /**
     * GET /api/dashboard
     * Returns all dashboard metrics: balances, recent transactions, budget alerts.
     */
    @GetMapping
    public ResponseEntity<DashboardDTO> getDashboard(Authentication auth) {
        Long userId = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found")).getId();
        return ResponseEntity.ok(dashboardService.getDashboard(userId));
    }
}
