package com.expensetracker.service;

import com.expensetracker.dto.TransactionDTO;
import com.expensetracker.model.Transaction;
import com.expensetracker.repository.TransactionRepository;
import com.opencsv.CSVWriter;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Service for generating reports (monthly, yearly, CSV, Excel).
 */
@Service
@Transactional(readOnly = true)
public class ReportService {

    @Autowired private TransactionRepository transactionRepository;
    @Autowired private TransactionService transactionService;

    /**
     * Monthly income vs expense summary for a given year.
     * Returns: { month -> { INCOME -> amount, EXPENSE -> amount } }
     */
    public Map<Integer, Map<String, BigDecimal>> getMonthlySummary(Long userId, int year) {
        Map<Integer, Map<String, BigDecimal>> result = new LinkedHashMap<>();

        // Initialize all 12 months
        for (int i = 1; i <= 12; i++) {
            Map<String, BigDecimal> monthData = new HashMap<>();
            monthData.put("INCOME", BigDecimal.ZERO);
            monthData.put("EXPENSE", BigDecimal.ZERO);
            result.put(i, monthData);
        }

        // Fill with actual data
        transactionRepository.getMonthlySummary(userId, year).forEach(row -> {
            int month = ((Number) row[0]).intValue();
            String type = row[1].toString();
            BigDecimal total = (BigDecimal) row[2];
            result.get(month).put(type, total);
        });

        return result;
    }

    /**
     * Category breakdown for a given month/year.
     */
    public Map<String, BigDecimal> getCategoryBreakdown(Long userId, int month, int year) {
        Map<String, BigDecimal> result = new LinkedHashMap<>();
        transactionRepository.getCategoryBreakdown(userId, month, year)
                .forEach(row -> result.put(row[0].toString(), (BigDecimal) row[1]));
        return result;
    }

    /**
     * Export all transactions to CSV format.
     */
    public byte[] exportToCsv(Long userId) throws IOException {
        List<TransactionDTO> transactions = transactionService.getAllForExport(userId);

        StringWriter sw = new StringWriter();
        try (CSVWriter writer = new CSVWriter(sw)) {
            // Header
            writer.writeNext(new String[]{
                    "ID", "Date", "Type", "Category", "Amount", "Description"
            });

            // Data rows
            for (TransactionDTO t : transactions) {
                writer.writeNext(new String[]{
                        t.getId().toString(),
                        t.getTransactionDate().toString(),
                        t.getTransactionType().toString(),
                        t.getCategory().toString(),
                        t.getAmount().toString(),
                        t.getDescription() != null ? t.getDescription() : ""
                });
            }
        }

        return sw.toString().getBytes();
    }

    /**
     * Export all transactions to Excel (.xlsx) format using Apache POI.
     */
    public byte[] exportToExcel(Long userId) throws IOException {
        List<TransactionDTO> transactions = transactionService.getAllForExport(userId);

        try (Workbook workbook = new XSSFWorkbook()) {
            Sheet sheet = workbook.createSheet("Transactions");

            // Style: header row
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.CORNFLOWER_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            // Header row
            Row headerRow = sheet.createRow(0);
            String[] headers = {"ID", "Date", "Type", "Category", "Amount", "Description"};
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
            }

            // Data rows
            int rowNum = 1;
            for (TransactionDTO t : transactions) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(t.getId());
                row.createCell(1).setCellValue(t.getTransactionDate().toString());
                row.createCell(2).setCellValue(t.getTransactionType().toString());
                row.createCell(3).setCellValue(t.getCategory().toString());
                row.createCell(4).setCellValue(t.getAmount().doubleValue());
                row.createCell(5).setCellValue(t.getDescription() != null ? t.getDescription() : "");
            }

            // Auto-size columns
            for (int i = 0; i < headers.length; i++) {
                sheet.autoSizeColumn(i);
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            workbook.write(out);
            return out.toByteArray();
        }
    }
}
