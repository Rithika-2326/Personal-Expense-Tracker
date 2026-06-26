/**
 * reports.js — Reports & Analytics: pie chart, bar chart, line chart, category breakdown.
 */

let pieChart = null;
let barChart = null;
let lineChart = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;

    const now = new Date();
    document.getElementById('month-filter').value = now.getMonth() + 1;
    document.getElementById('year-filter').value = now.getFullYear();

    await loadAllReports();

    document.getElementById('month-filter')?.addEventListener('change', loadAllReports);
    document.getElementById('year-filter')?.addEventListener('change', loadAllReports);
});

// ================================================================
// Load all report data
// ================================================================
async function loadAllReports() {
    const month = parseInt(document.getElementById('month-filter').value);
    const year = parseInt(document.getElementById('year-filter').value);

    await Promise.all([
        loadCategoryReport(month, year),
        loadMonthlyReport(year),
    ]);
}

// ================================================================
// Category Breakdown (Pie + Table)
// ================================================================
async function loadCategoryReport(month, year) {
    try {
        const data = await apiRequest(`/reports/category?month=${month}&year=${year}`);
        if (!data) return;

        renderPieChart(data);
        renderCategoryTable(data);

        // Summary
        const total = Object.values(data).reduce((s, v) => s + parseFloat(v), 0);
        setValue('category-total', formatCurrency(total, getUserCurrency()));
        setValue('category-count', Object.keys(data).length);

    } catch (err) {
        showToast('Failed to load category report: ' + err.message, 'danger');
    }
}

// ================================================================
// Monthly Report (Bar + Line)
// ================================================================
async function loadMonthlyReport(year) {
    try {
        const data = await apiRequest(`/reports/monthly?year=${year}`);
        if (!data) return;

        const months = MONTH_NAMES.map(m => m.substring(0, 3));
        const incomeArr = Object.values(data).map(m => parseFloat(m.INCOME || 0));
        const expenseArr = Object.values(data).map(m => parseFloat(m.EXPENSE || 0));
        const savingsArr = incomeArr.map((inc, i) => inc - expenseArr[i]);

        renderBarChart(months, incomeArr, expenseArr);
        renderLineChart(months, incomeArr, expenseArr, savingsArr);

        // Yearly summary
        const totalIncome = incomeArr.reduce((a, b) => a + b, 0);
        const totalExpense = expenseArr.reduce((a, b) => a + b, 0);
        const cur = getUserCurrency();
        setValue('yearly-income', formatCurrency(totalIncome, cur));
        setValue('yearly-expense', formatCurrency(totalExpense, cur));
        setValue('yearly-savings', formatCurrency(totalIncome - totalExpense, cur));

        const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome * 100) : 0;
        setValue('savings-rate', savingsRate.toFixed(1) + '%');

    } catch (err) {
        showToast('Failed to load monthly report: ' + err.message, 'danger');
    }
}

// ================================================================
// Pie Chart — Category Expenses
// ================================================================
function renderPieChart(data) {
    const canvas = document.getElementById('pie-chart');
    if (!canvas) return;

    const labels = Object.keys(data).map(k => categoryLabel(k));
    const values = Object.values(data).map(v => parseFloat(v));
    const colors = Object.keys(data).map(k => getCategoryColor(k));

    if (pieChart) pieChart.destroy();

    if (!labels.length) {
        canvas.parentElement.innerHTML = `<div class="empty-state" style="padding:60px">
            <div class="empty-state-icon">🍕</div>
            <div class="empty-state-text">No expenses in this period</div>
        </div>`;
        return;
    }

    pieChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: 'var(--bg-card)',
                hoverOffset: 12
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: 'var(--text-secondary)',
                        padding: 12,
                        font: { size: 12 },
                        generateLabels: chart => chart.data.labels.map((label, i) => ({
                            text: `${label} (${formatCurrency(values[i], getUserCurrency())})`,
                            fillStyle: colors[i],
                            hidden: false,
                            index: i
                        }))
                    }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.label}: ${formatCurrency(ctx.raw, getUserCurrency())}`,
                        afterLabel: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            return ` (${(ctx.raw / total * 100).toFixed(1)}%)`;
                        }
                    }
                }
            },
            cutout: '60%'
        }
    });
}

// ================================================================
// Bar Chart — Monthly Income vs Expense
// ================================================================
function renderBarChart(months, income, expense) {
    const canvas = document.getElementById('bar-chart');
    if (!canvas) return;
    if (barChart) barChart.destroy();

    barChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [
                { label: 'Income', data: income, backgroundColor: 'rgba(16,185,129,0.85)', borderRadius: 6, borderSkipped: false },
                { label: 'Expense', data: expense, backgroundColor: 'rgba(239,68,68,0.85)', borderRadius: 6, borderSkipped: false }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: 'var(--text-secondary)', font: { size: 12 } } },
                tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw, getUserCurrency())}` } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: 'var(--text-muted)' } },
                y: { grid: { color: 'var(--border-color)' }, ticks: { color: 'var(--text-muted)', callback: v => '₹' + (v >= 1000 ? (v/1000).toFixed(0)+'k' : v) } }
            }
        }
    });
}

// ================================================================
// Line Chart — Income vs Expense vs Savings trend
// ================================================================
function renderLineChart(months, income, expense, savings) {
    const canvas = document.getElementById('line-chart');
    if (!canvas) return;
    if (lineChart) lineChart.destroy();

    lineChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels: months,
            datasets: [
                {
                    label: 'Income',
                    data: income,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16,185,129,0.08)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#10b981',
                    pointRadius: 4
                },
                {
                    label: 'Expense',
                    data: expense,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239,68,68,0.08)',
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#ef4444',
                    pointRadius: 4
                },
                {
                    label: 'Savings',
                    data: savings,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99,102,241,0.06)',
                    borderWidth: 2,
                    borderDash: [6, 3],
                    fill: false,
                    tension: 0.4,
                    pointBackgroundColor: '#6366f1',
                    pointRadius: 3
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: 'var(--text-secondary)', font: { size: 12 } } },
                tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw, getUserCurrency())}` } }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: 'var(--text-muted)' } },
                y: { grid: { color: 'var(--border-color)' }, ticks: { color: 'var(--text-muted)', callback: v => '₹' + (v >= 1000 ? (v/1000).toFixed(0)+'k' : v) } }
            },
            interaction: { intersect: false, mode: 'index' }
        }
    });
}

// ================================================================
// Category Table
// ================================================================
function renderCategoryTable(data) {
    const tbody = document.getElementById('category-table-body');
    if (!tbody) return;

    const total = Object.values(data).reduce((s, v) => s + parseFloat(v), 0);
    const cur = getUserCurrency();

    const sorted = Object.entries(data).sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]));

    if (!sorted.length) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:30px">No data</td></tr>`;
        return;
    }

    tbody.innerHTML = sorted.map(([cat, amount]) => {
        const pct = total > 0 ? (parseFloat(amount) / total * 100) : 0;
        return `
        <tr>
            <td>
                <span class="${getCategoryBadgeClass(cat)}">
                    <i class="fas ${getCategoryIcon(cat)}"></i> ${categoryLabel(cat)}
                </span>
            </td>
            <td style="font-weight:600;color:var(--danger)">${formatCurrency(amount, cur)}</td>
            <td style="color:var(--text-muted)">${pct.toFixed(1)}%</td>
            <td style="width:120px">
                <div class="progress-bar-wrapper">
                    <div class="progress-bar-fill normal" style="width:${pct}%;background:${getCategoryColor(cat)}"></div>
                </div>
            </td>
        </tr>`;
    }).join('');
}

// ================================================================
// Export
// ================================================================
async function exportReport(format) {
    try {
        const token = getToken();
        const url = `${API_BASE}/reports/export/${format}`;
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        const blob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `transactions.${format === 'excel' ? 'xlsx' : 'csv'}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(a.href);
        showToast(`${format.toUpperCase()} exported!`, 'success');
    } catch (err) {
        showToast('Export failed: ' + err.message, 'danger');
    }
}

function setValue(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
