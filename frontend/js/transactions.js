/**
 * transactions.js — Transaction History: search, filter, sort, pagination, CRUD.
 */

let currentPage = 0;
let totalPages = 0;
let currentFilters = {};

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;
    initFilters();
    await loadTransactions();
});

// ================================================================
// Load Transactions
// ================================================================
async function loadTransactions(page = 0) {
    currentPage = page;
    const tbody = document.getElementById('transactions-tbody');
    const countEl = document.getElementById('result-count');

    if (tbody) showSkeleton(tbody, 8);

    const params = new URLSearchParams({
        page: page.toString(),
        size: '10',
        sortBy: currentFilters.sortBy || 'transactionDate',
        sortDir: currentFilters.sortDir || 'desc',
    });

    if (currentFilters.keyword) params.set('keyword', currentFilters.keyword);
    if (currentFilters.category) params.set('category', currentFilters.category);
    if (currentFilters.type) params.set('type', currentFilters.type);
    if (currentFilters.startDate) params.set('startDate', currentFilters.startDate);
    if (currentFilters.endDate) params.set('endDate', currentFilters.endDate);

    try {
        const data = await apiRequest(`/transactions?${params}`);
        if (!data) return;

        totalPages = data.totalPages;
        renderTransactions(data.content);

        if (countEl) {
            countEl.textContent = `Showing ${data.numberOfElements} of ${data.totalElements} transactions`;
        }

        renderPagination(
            document.getElementById('pagination'),
            currentPage, totalPages,
            p => loadTransactions(p)
        );
    } catch (err) {
        showToast('Failed to load transactions: ' + err.message, 'danger');
        if (tbody) tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state" style="padding:30px">
            <div class="empty-state-icon"><i class="fas fa-exclamation-circle"></i></div>
            <div class="empty-state-title">Failed to load</div>
            <div class="empty-state-text">${err.message}</div>
        </div></td></tr>`;
    }
}

// ================================================================
// Render Table
// ================================================================
function renderTransactions(transactions) {
    const tbody = document.getElementById('transactions-tbody');
    if (!tbody) return;

    if (!transactions.length) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state" style="padding:50px">
            <div class="empty-state-icon">📋</div>
            <div class="empty-state-title">No transactions found</div>
            <div class="empty-state-text">Try adjusting your filters or <a href="add-transaction.html">add a transaction</a></div>
        </div></td></tr>`;
        return;
    }

    const cur = getUserCurrency();
    tbody.innerHTML = transactions.map(t => `
        <tr class="animate-item" data-id="${t.id}">
            <td data-label="Date">${formatDate(t.transactionDate)}</td>
            <td data-label="Type">
                <span class="badge badge-${t.transactionType.toLowerCase()}">
                    <i class="fas ${t.transactionType === 'INCOME' ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
                    ${t.transactionType}
                </span>
            </td>
            <td data-label="Category">
                <span class="${getCategoryBadgeClass(t.category)}">
                    <i class="fas ${getCategoryIcon(t.category)}"></i>
                    ${categoryLabel(t.category)}
                </span>
            </td>
            <td data-label="Description" title="${t.description || ''}">${truncate(t.description, 30)}</td>
            <td data-label="Amount">
                <span style="font-weight:600;color:${t.transactionType === 'INCOME' ? 'var(--success)' : 'var(--danger)'}">
                    ${t.transactionType === 'INCOME' ? '+' : '-'}${formatCurrency(t.amount, cur)}
                </span>
            </td>
            <td data-label="Added">${formatDate(t.createdAt)}</td>
            <td data-label="Actions">
                <div class="d-flex gap-8">
                    <a href="add-transaction.html?id=${t.id}" class="btn btn-outline btn-sm btn-icon" title="Edit">
                        <i class="fas fa-edit"></i>
                    </a>
                    <button class="btn btn-danger btn-sm btn-icon" onclick="deleteTransaction(${t.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// ================================================================
// Filters
// ================================================================
function initFilters() {
    // Search input with debounce
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                currentFilters.keyword = searchInput.value.trim() || undefined;
                loadTransactions(0);
            }, 400);
        });
    }

    // Filter dropdowns
    const bindFilter = (id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('change', () => {
            currentFilters[key] = el.value || undefined;
            loadTransactions(0);
        });
    };

    bindFilter('filter-type', 'type');
    bindFilter('filter-category', 'category');
    bindFilter('filter-start', 'startDate');
    bindFilter('filter-end', 'endDate');

    // Sort
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', () => {
            const [sortBy, sortDir] = sortSelect.value.split('_');
            currentFilters.sortBy = sortBy;
            currentFilters.sortDir = sortDir;
            loadTransactions(0);
        });
    }

    // Clear filters
    document.getElementById('clear-filters')?.addEventListener('click', () => {
        currentFilters = {};
        document.querySelectorAll('#filter-form input, #filter-form select').forEach(el => el.value = '');
        if (searchInput) searchInput.value = '';
        loadTransactions(0);
    });
}

// ================================================================
// Delete Transaction
// ================================================================
async function deleteTransaction(id) {
    showConfirm(
        'Delete Transaction',
        'Are you sure you want to delete this transaction? This action cannot be undone.',
        async () => {
            try {
                await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
                showToast('Transaction deleted successfully.', 'success');
                await loadTransactions(currentPage);
            } catch (err) {
                showToast('Failed to delete: ' + err.message, 'danger');
            }
        }
    );
}

// ================================================================
// Export Functions
// ================================================================
async function exportCsv() {
    try {
        const token = getToken();
        const a = document.createElement('a');
        a.href = `${API_BASE}/reports/export/csv`;
        a.setAttribute('download', 'transactions.csv');

        // Fetch with auth header
        const res = await fetch(a.href, { headers: { Authorization: `Bearer ${token}` } });
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        a.href = url;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('CSV exported successfully!', 'success');
    } catch(err) {
        showToast('Export failed: ' + err.message, 'danger');
    }
}

async function exportExcel() {
    try {
        const token = getToken();
        const res = await fetch(`${API_BASE}/reports/export/excel`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'transactions.xlsx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Excel exported successfully!', 'success');
    } catch(err) {
        showToast('Export failed: ' + err.message, 'danger');
    }
}
