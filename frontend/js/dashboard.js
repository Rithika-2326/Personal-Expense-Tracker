/**
 * dashboard.js — Dashboard page: loads stats, charts, recent transactions, budget alerts.
 */

let incomeExpenseChart = null;
let categoryChart = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;
    await loadDashboard();
});

async function loadDashboard() {
    showLoadingState();
    try {
        const data = await apiRequest('/dashboard');
        if (!data) return;

        renderStatCards(data);
        renderBudgetAlerts(data.budgetAlerts || []);
        renderRecentTransactions(data.recentTransactions || []);
        renderCategoryChart(data.categoryExpenses || {});
        renderIncomeExpenseChart();
        renderBudgetProgress(data.budgets || []);

        // Set greeting
        const greetEl = document.getElementById('greeting');
        if (greetEl) {
            const hour = new Date().getHours();
            const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
            greetEl.textContent = `${greeting}, ${data.userName || 'there'} 👋`;
        }

        // Month label
        const monthEl = document.getElementById('current-month');
        if (monthEl) {
            monthEl.textContent = `${getMonthName(data.currentMonth)} ${data.currentYear}`;
        }

    } catch (err) {
        showToast('Failed to load dashboard: ' + err.message, 'danger');
    }
}

// ================================================================
// Stat Cards
// ================================================================
function renderStatCards(data) {
    const cur = getUserCurrency();

    setValue('stat-income', formatCurrency(data.totalIncome, cur));
    setValue('stat-expense', formatCurrency(data.totalExpense, cur));
    setValue('stat-balance', formatCurrency(data.currentBalance, cur));
    setValue('stat-monthly-income', formatCurrency(data.monthlyIncome, cur));
    setValue('stat-monthly-expense', formatCurrency(data.monthlyExpense, cur));
    setValue('stat-savings', formatCurrency(data.monthlySavings, cur));
}

// ================================================================
// Budget Alerts
// ================================================================
function renderBudgetAlerts(alerts) {
    const container = document.getElementById('budget-alerts');
    const section = document.getElementById('alerts-section');

    if (!alerts.length) {
        if (section) section.classList.add('hidden');
        return;
    }

    if (section) section.classList.remove('hidden');
    if (!container) return;

    container.innerHTML = alerts.map(a => {
        const isCritical = a.alertStatus === 'CRITICAL';
        return `
        <div class="alert-card ${isCritical ? 'critical' : 'warning'} animate-item">
            <i class="fas ${isCritical ? 'fa-exclamation-circle' : 'fa-exclamation-triangle'} alert-icon ${isCritical ? 'critical' : 'warning'}"></i>
            <div class="alert-content">
                <div class="alert-title">
                    ${isCritical ? '🚨 Budget Exceeded' : '⚠️ Budget Warning'} — ${categoryLabel(a.category)}
                </div>
                <div class="alert-message">
                    Spent ${formatCurrency(a.spentAmount, getUserCurrency())} of 
                    ${formatCurrency(a.budgetAmount, getUserCurrency())} 
                    (${a.percentageUsed?.toFixed(1)}% used)
                </div>
            </div>
            <span class="badge badge-${isCritical ? 'critical' : 'warning'}">${a.percentageUsed?.toFixed(0)}%</span>
        </div>`;
    }).join('');
}

// ================================================================
// Recent Transactions
// ================================================================
function renderRecentTransactions(transactions) {
    const tbody = document.getElementById('recent-transactions');
    if (!tbody) return;

    if (!transactions.length) {
        tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state" style="padding:30px">
            <div class="empty-state-icon"><i class="fas fa-receipt"></i></div>
            <div class="empty-state-title">No transactions yet</div>
            <div class="empty-state-text"><a href="add-transaction.html">Add your first transaction</a></div>
        </div></td></tr>`;
        return;
    }

    const cur = getUserCurrency();
    tbody.innerHTML = transactions.map(t => `
        <tr class="animate-item">
            <td data-label="Date">${formatDate(t.transactionDate)}</td>
            <td data-label="Type">
                <span class="badge badge-${t.transactionType.toLowerCase()}">${t.transactionType}</span>
            </td>
            <td data-label="Category">
                <span class="${getCategoryBadgeClass(t.category)}">
                    <i class="fas ${getCategoryIcon(t.category)}"></i>
                    ${categoryLabel(t.category)}
                </span>
            </td>
            <td data-label="Description">${truncate(t.description, 25)}</td>
            <td data-label="Amount">
                <strong style="color: ${t.transactionType === 'INCOME' ? 'var(--success)' : 'var(--danger)'}">
                    ${t.transactionType === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount, cur)}
                </strong>
            </td>
        </tr>
    `).join('');
}

// ================================================================
// Budget Progress Bars
// ================================================================
function renderBudgetProgress(budgets) {
    const container = document.getElementById('budget-progress-list');
    if (!container || !budgets.length) return;

    const cur = getUserCurrency();
    container.innerHTML = budgets.slice(0, 5).map(b => {
        const pct = Math.min(b.percentageUsed || 0, 100);
        const statusClass = b.alertStatus?.toLowerCase() || 'normal';
        return `
        <div class="mb-16">
            <div class="d-flex justify-between mb-4">
                <span style="font-size:0.83rem;font-weight:500;color:var(--text-primary)">
                    <i class="fas ${getCategoryIcon(b.category)}" style="color:${getCategoryColor(b.category)};margin-right:6px"></i>
                    ${categoryLabel(b.category)}
                </span>
                <span style="font-size:0.78rem;color:var(--text-muted)">
                    ${formatCurrency(b.spentAmount, cur)} / ${formatCurrency(b.budgetAmount, cur)}
                </span>
            </div>
            <div class="progress-bar-wrapper">
                <div class="progress-bar-fill ${statusClass}" style="width: ${pct}%"></div>
            </div>
            <div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;text-align:right">
                ${pct.toFixed(1)}%
                ${b.alertStatus === 'CRITICAL' ? '<span style="color:var(--danger)"> ● Over budget</span>' : ''}
                ${b.alertStatus === 'WARNING' ? '<span style="color:var(--warning)"> ● Near limit</span>' : ''}
            </div>
        </div>`;
    }).join('');
}

// ================================================================
// Charts
// ================================================================
async function renderCategoryChart(categoryExpenses) {
    const canvas = document.getElementById('category-chart');
    if (!canvas) return;

    const labels = Object.keys(categoryExpenses).map(k => categoryLabel(k));
    const values = Object.values(categoryExpenses).map(v => parseFloat(v));
    const colors = Object.keys(categoryExpenses).map(k => getCategoryColor(k));

    if (categoryChart) categoryChart.destroy();

    if (!labels.length) {
        canvas.parentElement.innerHTML = `<div class="empty-state" style="padding:40px">
            <div class="empty-state-icon">📊</div>
            <div class="empty-state-text">No expenses this month</div>
        </div>`;
        return;
    }

    categoryChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim(),
                        padding: 16,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.label}: ${formatCurrency(ctx.raw, getUserCurrency())}`
                    }
                }
            },
            cutout: '70%'
        }
    });
}

async function renderIncomeExpenseChart() {
    const canvas = document.getElementById('income-expense-chart');
    if (!canvas) return;

    try {
        const year = new Date().getFullYear();
        const data = await apiRequest(`/reports/monthly?year=${year}`);
        if (!data) return;

        const months = MONTH_NAMES.slice(0, 12).map((m, i) => m.substring(0, 3));
        const income = Object.values(data).map(m => parseFloat(m.INCOME || 0));
        const expense = Object.values(data).map(m => parseFloat(m.EXPENSE || 0));

        if (incomeExpenseChart) incomeExpenseChart.destroy();

        incomeExpenseChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'Income',
                        data: income,
                        backgroundColor: 'rgba(16,185,129,0.8)',
                        borderRadius: 6,
                        borderSkipped: false
                    },
                    {
                        label: 'Expense',
                        data: expense,
                        backgroundColor: 'rgba(239,68,68,0.8)',
                        borderRadius: 6,
                        borderSkipped: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: {
                            color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary').trim(),
                            font: { size: 12 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => ` ${ctx.dataset.label}: ${formatCurrency(ctx.raw, getUserCurrency())}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: 'var(--text-muted)', font: { size: 11 } }
                    },
                    y: {
                        grid: { color: 'var(--border-color)' },
                        ticks: {
                            color: 'var(--text-muted)',
                            font: { size: 11 },
                            callback: v => '₹' + (v >= 1000 ? (v/1000).toFixed(0) + 'k' : v)
                        }
                    }
                }
            }
        });
    } catch(e) { /* Chart is optional */ }
}

// ================================================================
// Helpers
// ================================================================
function setValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function showLoadingState() {
    ['stat-income','stat-expense','stat-balance','stat-savings'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.textContent = '…'; el.style.animation = 'pulse 1.5s ease infinite'; }
    });
}
