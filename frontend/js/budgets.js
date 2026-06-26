/**
 * budgets.js — Budget management: create, edit, delete, progress bars, alerts.
 */

let currentMonth = new Date().getMonth() + 1;
let currentYear = new Date().getFullYear();
let editingBudgetId = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;

    initMonthYearSelectors();
    await loadBudgets();
    setupBudgetForm();
});

// ================================================================
// Month/Year Selectors
// ================================================================
function initMonthYearSelectors() {
    const monthSel = document.getElementById('month-selector');
    const yearSel = document.getElementById('year-selector');

    if (monthSel) {
        MONTH_NAMES.forEach((m, i) => {
            const opt = document.createElement('option');
            opt.value = i + 1;
            opt.textContent = m;
            opt.selected = (i + 1) === currentMonth;
            monthSel.appendChild(opt);
        });
        monthSel.addEventListener('change', () => {
            currentMonth = parseInt(monthSel.value);
            loadBudgets();
        });
    }

    if (yearSel) {
        const y = new Date().getFullYear();
        for (let yr = y - 2; yr <= y + 1; yr++) {
            const opt = document.createElement('option');
            opt.value = yr;
            opt.textContent = yr;
            opt.selected = yr === currentYear;
            yearSel.appendChild(opt);
        }
        yearSel.addEventListener('change', () => {
            currentYear = parseInt(yearSel.value);
            loadBudgets();
        });
    }
}

// ================================================================
// Load Budgets
// ================================================================
async function loadBudgets() {
    const container = document.getElementById('budgets-container');
    if (!container) return;

    container.innerHTML = `<div class="d-flex align-center gap-8" style="padding:40px;justify-content:center">
        <div class="spinner"></div><span style="color:var(--text-muted)">Loading budgets…</span>
    </div>`;

    try {
        const budgets = await apiRequest(`/budgets?month=${currentMonth}&year=${currentYear}`);
        if (!budgets) return;

        // Update alert section
        renderBudgetAlerts(budgets);
        renderBudgetCards(budgets);
        updateSummary(budgets);

    } catch (err) {
        showToast('Failed to load budgets: ' + err.message, 'danger');
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div>
            <div class="empty-state-title">Failed to load budgets</div>
            <div class="empty-state-text">${err.message}</div></div>`;
    }
}

// ================================================================
// Render Budget Cards
// ================================================================
function renderBudgetCards(budgets) {
    const container = document.getElementById('budgets-container');
    if (!container) return;

    if (!budgets.length) {
        container.innerHTML = `<div class="empty-state">
            <div class="empty-state-icon">💰</div>
            <div class="empty-state-title">No budgets for ${getMonthName(currentMonth)} ${currentYear}</div>
            <div class="empty-state-text">Set a budget for each spending category to track your expenses.</div>
        </div>`;
        return;
    }

    const cur = getUserCurrency();
    container.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px">
        ${budgets.map(b => {
            const pct = Math.min(b.percentageUsed || 0, 100);
            const statusClass = b.alertStatus?.toLowerCase() || 'normal';
            const statusLabel = b.alertStatus === 'CRITICAL' ? '🚨 Over Budget'
                              : b.alertStatus === 'WARNING' ? '⚠️ Near Limit'
                              : '✅ On Track';

            return `
            <div class="card animate-item" style="overflow:hidden;">
                <div style="height:4px;background:${getCategoryColor(b.category)}"></div>
                <div class="card-body">
                    <div class="d-flex justify-between align-center mb-16">
                        <div class="d-flex align-center gap-8">
                            <div style="width:38px;height:38px;border-radius:10px;background:${getCategoryColor(b.category)}22;
                                        display:flex;align-items:center;justify-content:center;color:${getCategoryColor(b.category)}">
                                <i class="fas ${getCategoryIcon(b.category)}"></i>
                            </div>
                            <div>
                                <div style="font-weight:600;font-size:0.9rem">${categoryLabel(b.category)}</div>
                                <div style="font-size:0.72rem;color:var(--text-muted)">${getMonthName(b.month)} ${b.year}</div>
                            </div>
                        </div>
                        <div class="d-flex gap-8">
                            <button class="btn btn-outline btn-sm btn-icon" onclick="openEditBudget(${b.id}, ${b.budgetAmount})" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger btn-sm btn-icon" onclick="deleteBudget(${b.id})" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>

                    <div class="d-flex justify-between mb-8">
                        <span style="font-size:0.8rem;color:var(--text-secondary)">
                            <strong style="color:var(--text-primary)">${formatCurrency(b.spentAmount, cur)}</strong> spent
                        </span>
                        <span style="font-size:0.8rem;color:var(--text-secondary)">
                            of <strong style="color:var(--text-primary)">${formatCurrency(b.budgetAmount, cur)}</strong>
                        </span>
                    </div>

                    <div class="progress-bar-wrapper" style="margin-bottom:8px">
                        <div class="progress-bar-fill ${statusClass}" style="width:${pct}%"></div>
                    </div>

                    <div class="d-flex justify-between align-center">
                        <span style="font-size:0.75rem;color:var(--text-muted)">${pct.toFixed(1)}% used</span>
                        <span style="font-size:0.75rem;font-weight:500;color:${
                            b.alertStatus === 'CRITICAL' ? 'var(--danger)' :
                            b.alertStatus === 'WARNING' ? 'var(--warning)' : 'var(--success)'
                        }">${statusLabel}</span>
                    </div>

                    <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-color);
                                font-size:0.78rem;color:var(--text-muted)">
                        Remaining: <strong style="color:${b.remainingAmount >= 0 ? 'var(--success)' : 'var(--danger)'}">
                            ${formatCurrency(Math.abs(b.remainingAmount), cur)}
                            ${b.remainingAmount < 0 ? ' over budget' : ''}
                        </strong>
                    </div>
                </div>
            </div>`;
        }).join('')}
    </div>`;
}

// ================================================================
// Budget Alerts
// ================================================================
function renderBudgetAlerts(budgets) {
    const alertsDiv = document.getElementById('budget-alert-banner');
    if (!alertsDiv) return;

    const alerts = budgets.filter(b => b.alertStatus !== 'NORMAL');
    if (!alerts.length) { alertsDiv.classList.add('hidden'); return; }

    alertsDiv.classList.remove('hidden');
    alertsDiv.innerHTML = alerts.map(a => {
        const isCritical = a.alertStatus === 'CRITICAL';
        return `
        <div class="alert-card ${isCritical ? 'critical' : 'warning'}">
            <i class="fas ${isCritical ? 'fa-exclamation-circle' : 'fa-exclamation-triangle'} alert-icon ${isCritical ? 'critical' : 'warning'}"></i>
            <div class="alert-content">
                <div class="alert-title">${categoryLabel(a.category)} — ${isCritical ? 'Budget Exceeded!' : 'Approaching Limit'}</div>
                <div class="alert-message">${formatCurrency(a.spentAmount, getUserCurrency())} / ${formatCurrency(a.budgetAmount, getUserCurrency())} (${a.percentageUsed?.toFixed(1)}%)</div>
            </div>
        </div>`;
    }).join('');
}

// ================================================================
// Summary Stats
// ================================================================
function updateSummary(budgets) {
    const cur = getUserCurrency();
    const totalBudget = budgets.reduce((s, b) => s + parseFloat(b.budgetAmount || 0), 0);
    const totalSpent = budgets.reduce((s, b) => s + parseFloat(b.spentAmount || 0), 0);

    setValue('total-budget', formatCurrency(totalBudget, cur));
    setValue('total-spent', formatCurrency(totalSpent, cur));
    setValue('total-remaining', formatCurrency(totalBudget - totalSpent, cur));
    setValue('budgets-count', budgets.length);
    setValue('alerts-count', budgets.filter(b => b.alertStatus !== 'NORMAL').length);
}

// ================================================================
// Budget Form (Create)
// ================================================================
function setupBudgetForm() {
    const form = document.getElementById('budget-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const category = document.getElementById('budget-category').value;
        const budgetAmount = parseFloat(document.getElementById('budget-amount').value);
        const month = parseInt(document.getElementById('budget-month').value);
        const year = parseInt(document.getElementById('budget-year').value);

        if (!category || !budgetAmount || !month || !year) {
            showToast('Please fill in all fields.', 'warning');
            return;
        }

        const btn = document.getElementById('budget-submit-btn');
        btn.disabled = true;

        try {
            if (editingBudgetId) {
                await apiRequest(`/budgets/${editingBudgetId}`, {
                    method: 'PUT', body: JSON.stringify({ budgetAmount, month, year, category })
                });
                showToast('Budget updated!', 'success');
                editingBudgetId = null;
                btn.innerHTML = '<i class="fas fa-plus"></i> Set Budget';
            } else {
                await apiRequest('/budgets', { method: 'POST', body: JSON.stringify({ category, budgetAmount, month, year }) });
                showToast('Budget created!', 'success');
            }
            form.reset();
            setCurrentMonthYear();
            closeModal();
            await loadBudgets();
        } catch (err) {
            showToast('Error: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
        }
    });

    setCurrentMonthYear();
}

function setCurrentMonthYear() {
    const now = new Date();
    const mEl = document.getElementById('budget-month');
    const yEl = document.getElementById('budget-year');
    if (mEl) mEl.value = now.getMonth() + 1;
    if (yEl) yEl.value = now.getFullYear();
}

// ================================================================
// Edit Budget
// ================================================================
function openEditBudget(id, amount) {
    editingBudgetId = id;
    document.getElementById('budget-amount').value = amount;
    document.getElementById('budget-submit-btn').innerHTML = '<i class="fas fa-save"></i> Update Budget';
    openModal();
}

// ================================================================
// Delete Budget
// ================================================================
async function deleteBudget(id) {
    showConfirm('Delete Budget', 'Are you sure you want to delete this budget?', async () => {
        try {
            await apiRequest(`/budgets/${id}`, { method: 'DELETE' });
            showToast('Budget deleted.', 'success');
            await loadBudgets();
        } catch (err) {
            showToast('Error: ' + err.message, 'danger');
        }
    });
}

// ================================================================
// Modal helpers
// ================================================================
function openModal() { document.getElementById('budget-modal')?.classList.remove('hidden'); }
function closeModal() {
    document.getElementById('budget-modal')?.classList.add('hidden');
    editingBudgetId = null;
    document.getElementById('budget-form')?.reset();
    setCurrentMonthYear();
    document.getElementById('budget-submit-btn').innerHTML = '<i class="fas fa-plus"></i> Set Budget';
}

function setValue(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
