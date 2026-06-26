package com.expensetracker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main entry point for the Personal Expense Tracker application.
 * Spring Boot application with JPA, Security, and Web support.
 */
@SpringBootApplication
public class ExpenseTrackerApplication {

    public static void main(String[] args) {
        SpringApplication.run(ExpenseTrackerApplication.class, args);
        System.out.println("\n========================================");
        System.out.println("  Personal Expense Tracker Started!");
        System.out.println("  API Base URL: http://localhost:8080/api");
        System.out.println("========================================\n");
    }
}
