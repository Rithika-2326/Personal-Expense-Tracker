package com.expensetracker.controller;

import com.expensetracker.repository.UserRepository;
import com.expensetracker.service.ReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

/**
 * REST controller for Reports and Analytics — monthly summaries, category breakdown,
 * and file export (CSV / Excel).
 */
@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*")
public class ReportController {

    @Autowired private ReportService reportService;
    @Autowired private UserRepository userRepository;

    /**
     * GET /api/reports/monthly?year=2024
     * Monthly income vs expense summary.
     */
    @GetMapping("/monthly")
    public ResponseEntity<Map<Integer, Map<String, BigDecimal>>> getMonthly(
            Authentication auth,
            @RequestParam(defaultValue = "0") int year) {

        int y = year == 0 ? LocalDate.now().getYear() : year;
        return ResponseEntity.ok(reportService.getMonthlySummary(getUserId(auth), y));
    }

    /**
     * GET /api/reports/category?month=6&year=2024
     * Category-wise expense breakdown.
     */
    @GetMapping("/category")
    public ResponseEntity<Map<String, BigDecimal>> getCategory(
            Authentication auth,
            @RequestParam(defaultValue = "0") int month,
            @RequestParam(defaultValue = "0") int year) {

        LocalDate now = LocalDate.now();
        int m = month == 0 ? now.getMonthValue() : month;
        int y = year == 0 ? now.getYear() : year;

        return ResponseEntity.ok(reportService.getCategoryBreakdown(getUserId(auth), m, y));
    }

    /**
     * GET /api/reports/export/csv
     * Download all transactions as CSV file.
     */
    @GetMapping("/export/csv")
    public ResponseEntity<byte[]> exportCsv(Authentication auth) throws IOException {
        byte[] data = reportService.exportToCsv(getUserId(auth));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"transactions.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(data);
    }

    /**
     * GET /api/reports/export/excel
     * Download all transactions as Excel (.xlsx) file.
     */
    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportExcel(Authentication auth) throws IOException {
        byte[] data = reportService.exportToExcel(getUserId(auth));
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"transactions.xlsx\"")
                .contentType(MediaType.parseMediaType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    // ---- Helper ----
    private Long getUserId(Authentication auth) {
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found")).getId();
    }
}
