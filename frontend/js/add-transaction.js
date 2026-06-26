/**
 * add-transaction.js — Add / Edit Transaction form.
 * Detects ?id= param for edit mode.
 */

let editId = null;

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;

    // Check if editing
    const params = new URLSearchParams(window.location.search);
    editId = params.get('id');

    // Set today's date as default
    const dateInput = document.getElementById('transaction-date');
    if (dateInput) dateInput.value = new Date().toISOString().split('T')[0];

    if (editId) {
        document.getElementById('form-title').textContent = 'Edit Transaction';
        document.getElementById('submit-btn').innerHTML = '<i class="fas fa-save"></i> Save Changes';
        await loadTransactionForEdit(editId);
    }

    setupForm();
    setupTypeToggle();
});

// ================================================================
// Load existing transaction for edit
// ================================================================
async function loadTransactionForEdit(id) {
    try {
        const t = await apiRequest(`/transactions/${id}`);
        if (!t) return;

        document.getElementById('amount').value = t.amount;
        document.getElementById('transaction-date').value = t.transactionDate;
        document.getElementById('category').value = t.category;
        document.getElementById('description').value = t.description || '';

        // Set type toggle
        document.querySelectorAll('.type-toggle-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.type === t.transactionType);
        });
        document.getElementById('transaction-type').value = t.transactionType;

    } catch (err) {
        showToast('Failed to load transaction: ' + err.message, 'danger');
    }
}

// ================================================================
// Form Submission
// ================================================================
function setupForm() {
    const form = document.getElementById('transaction-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearFormErrors();

        const amount = parseFloat(document.getElementById('amount').value);
        const transactionType = document.getElementById('transaction-type').value;
        const category = document.getElementById('category').value;
        const transactionDate = document.getElementById('transaction-date').value;
        const description = document.getElementById('description').value.trim();

        let valid = true;
        if (!amount || amount <= 0) { markError('amount', 'Amount must be greater than 0'); valid = false; }
        if (!transactionType) { markError('transaction-type', 'Please select Income or Expense'); valid = false; }
        if (!category) { markError('category', 'Please select a category'); valid = false; }
        if (!transactionDate) { markError('transaction-date', 'Date is required'); valid = false; }
        if (!valid) return;

        const payload = { amount, transactionType, category, transactionDate, description };

        const btn = document.getElementById('submit-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner spinner-sm"></span> Saving…';

        try {
            if (editId) {
                await apiRequest(`/transactions/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
                showToast('Transaction updated!', 'success');
            } else {
                await apiRequest('/transactions', { method: 'POST', body: JSON.stringify(payload) });
                showToast('Transaction added!', 'success');
                form.reset();
                document.getElementById('transaction-date').value = new Date().toISOString().split('T')[0];
                // Reset type toggle
                document.querySelectorAll('.type-toggle-btn').forEach(b => b.classList.remove('active'));
                document.getElementById('transaction-type').value = '';
            }
            setTimeout(() => { window.location.href = 'transactions.html'; }, 800);
        } catch(err) {
            showToast('Error: ' + err.message, 'danger');
            btn.disabled = false;
            btn.innerHTML = editId
                ? '<i class="fas fa-save"></i> Save Changes'
                : '<i class="fas fa-plus"></i> Add Transaction';
        }
    });
}

// ================================================================
// Income / Expense Type Toggle
// ================================================================
function setupTypeToggle() {
    document.querySelectorAll('.type-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.type-toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('transaction-type').value = btn.dataset.type;

            // Filter categories based on type
            updateCategoriesForType(btn.dataset.type);
        });
    });
}

function updateCategoriesForType(type) {
    const sel = document.getElementById('category');
    if (!sel) return;

    const incomeCategories = ['SALARY', 'INVESTMENT', 'OTHER'];
    const expenseCategories = ['FOOD', 'TRAVEL', 'SHOPPING', 'BILLS', 'HEALTH', 'EDUCATION', 'ENTERTAINMENT', 'OTHER'];

    Array.from(sel.options).forEach(opt => {
        if (!opt.value) return; // keep placeholder
        if (type === 'INCOME') {
            opt.hidden = !incomeCategories.includes(opt.value);
        } else if (type === 'EXPENSE') {
            opt.hidden = !expenseCategories.includes(opt.value);
        } else {
            opt.hidden = false;
        }
    });

    sel.value = '';
}

// ================================================================
// Form error helpers
// ================================================================
function markError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('error');
    const errEl = document.getElementById(id + '-error');
    if (errEl) errEl.textContent = msg;
}

function clearFormErrors() {
    document.querySelectorAll('.form-control.error').forEach(el => el.classList.remove('error'));
    document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
}
