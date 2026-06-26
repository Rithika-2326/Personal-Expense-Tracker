/**
 * utils.js — Shared helpers, formatters, toast notifications, and sidebar logic.
 * Used across all authenticated pages.
 */

// ================================================================
// Configuration
// ================================================================
const API_BASE = 'http://localhost:8080/api';

// ================================================================
// Auth helpers
// ================================================================
function getToken() { return localStorage.getItem('et_token'); }
function getUser() {
    try { return JSON.parse(localStorage.getItem('et_user') || 'null'); }
    catch(e) { return null; }
}

function setAuth(token, user) {
    localStorage.setItem('et_token', token);
    localStorage.setItem('et_user', JSON.stringify(user));
}

function clearAuth() {
    localStorage.removeItem('et_token');
    localStorage.removeItem('et_user');
}

function requireAuth() {
    if (!getToken()) {
        window.location.href = 'login.html';
        return false;
    }
    return true;
}

function logout() {
    clearAuth();
    window.location.href = 'login.html';
}

// ================================================================
// API Request helper
// ================================================================
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
        const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });

        if (res.status === 401) {
            clearAuth();
            window.location.href = 'login.html';
            return null;
        }

        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json') ? await res.json() : null;

        if (!res.ok) {
            const msg = data?.message || data?.errors ? JSON.stringify(data.errors) : `HTTP ${res.status}`;
            throw new Error(msg);
        }

        return data;
    } catch (err) {
        if (err instanceof TypeError) {
            throw new Error('Cannot connect to server. Make sure the backend is running on port 8080.');
        }
        throw err;
    }
}

// ================================================================
// Currency Formatter
// ================================================================
function formatCurrency(amount, currency = 'INR') {
    const num = parseFloat(amount) || 0;
    try {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        }).format(num);
    } catch(e) {
        return `₹${num.toFixed(2)}`;
    }
}

function getUserCurrency() {
    const user = getUser();
    return user?.currency || 'INR';
}

// ================================================================
// Date Formatter
// ================================================================
function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDateInput(dateStr) {
    if (!dateStr) return '';
    return new Date(dateStr).toISOString().split('T')[0];
}

const MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];
function getMonthName(n) { return MONTH_NAMES[(n - 1)] || ''; }

// ================================================================
// Category helpers
// ================================================================
const CATEGORY_ICONS = {
    FOOD: 'fa-utensils', TRAVEL: 'fa-plane', SHOPPING: 'fa-shopping-bag',
    BILLS: 'fa-file-invoice-dollar', HEALTH: 'fa-heartbeat', EDUCATION: 'fa-graduation-cap',
    ENTERTAINMENT: 'fa-film', SALARY: 'fa-money-bill-wave', INVESTMENT: 'fa-chart-line', OTHER: 'fa-circle'
};

const CATEGORY_COLORS = {
    FOOD: '#ef4444', TRAVEL: '#3b82f6', SHOPPING: '#a855f7',
    BILLS: '#f59e0b', HEALTH: '#10b981', EDUCATION: '#0ea5e9',
    ENTERTAINMENT: '#f43f5e', SALARY: '#10b981', INVESTMENT: '#6366f1', OTHER: '#64748b'
};

function getCategoryIcon(cat) { return CATEGORY_ICONS[cat] || 'fa-circle'; }
function getCategoryColor(cat) { return CATEGORY_COLORS[cat] || '#64748b'; }
function getCategoryBadgeClass(cat) { return `badge badge-${cat.toLowerCase()}`; }
function categoryLabel(cat) { return cat ? cat.charAt(0) + cat.slice(1).toLowerCase() : '—'; }

// ================================================================
// Toast Notifications
// ================================================================
function showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const icons = { success: 'fa-check-circle', danger: 'fa-times-circle',
                    warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${icons[type] || icons.info} toast-icon"></i>
        <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('hide');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ================================================================
// Theme Toggle
// ================================================================
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('et_theme', theme);
}

function initTheme() {
    const saved = localStorage.getItem('et_theme') || 'light';
    applyTheme(saved);
    return saved;
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    applyTheme(next);
    updateThemeButtons(next);
    return next;
}

function updateThemeButtons(theme) {
    const isDark = theme === 'dark';
    document.querySelectorAll('.theme-icon').forEach(el => {
        el.className = `fas ${isDark ? 'fa-sun' : 'fa-moon'} theme-icon`;
    });
}

// ================================================================
// Sidebar Logic
// ================================================================
function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    const toggleBtn = document.getElementById('sidebar-toggle');

    if (!sidebar) return;

    // Mobile toggle
    toggleBtn?.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        overlay?.classList.toggle('show');
    });

    overlay?.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay?.classList.remove('show');
    });

    // Set active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    document.querySelectorAll('.nav-link[href]').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // Set user info in sidebar
    const user = getUser();
    if (user) {
        const nameEl = document.getElementById('sidebar-user-name');
        const avatarEl = document.getElementById('sidebar-user-avatar');
        if (nameEl) nameEl.textContent = user.name || 'User';
        if (avatarEl) avatarEl.textContent = (user.name || 'U').charAt(0).toUpperCase();
    }
}

// ================================================================
// Confirm Modal
// ================================================================
function showConfirm(title, message, onConfirm) {
    // Remove existing modal
    document.getElementById('confirm-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'confirm-modal';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal">
            <div class="modal-header">
                <h3 class="modal-title">${title}</h3>
                <button class="modal-close" onclick="document.getElementById('confirm-modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <p style="color: var(--text-secondary); font-size: 0.9rem;">${message}</p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline" onclick="document.getElementById('confirm-modal').remove()">Cancel</button>
                <button class="btn btn-danger" id="confirm-ok">Delete</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('confirm-ok').addEventListener('click', () => {
        modal.remove();
        onConfirm();
    });
}

// ================================================================
// Truncate text
// ================================================================
function truncate(str, len = 30) {
    if (!str) return '—';
    return str.length > len ? str.substring(0, len) + '…' : str;
}

// ================================================================
// Pagination Renderer
// ================================================================
function renderPagination(container, currentPage, totalPages, onPageChange) {
    if (!container) return;
    container.innerHTML = '';
    if (totalPages <= 1) return;

    const createBtn = (label, page, disabled = false, active = false) => {
        const btn = document.createElement('button');
        btn.className = `page-btn ${active ? 'active' : ''}`;
        btn.innerHTML = label;
        btn.disabled = disabled;
        if (!disabled) btn.addEventListener('click', () => onPageChange(page));
        return btn;
    };

    container.appendChild(createBtn('<i class="fas fa-chevron-left"></i>', currentPage - 1, currentPage === 0));
    for (let i = 0; i < totalPages; i++) {
        if (i < 3 || i === totalPages - 1 || Math.abs(i - currentPage) <= 1) {
            container.appendChild(createBtn(i + 1, i, false, i === currentPage));
        } else if (i === 3 && currentPage > 4) {
            const dots = document.createElement('span');
            dots.textContent = '…';
            dots.style.padding = '0 6px';
            dots.style.color = 'var(--text-muted)';
            container.appendChild(dots);
        }
    }
    container.appendChild(createBtn('<i class="fas fa-chevron-right"></i>', currentPage + 1, currentPage === totalPages - 1));
}

// ================================================================
// Skeleton Loader
// ================================================================
function showSkeleton(container, rows = 5) {
    if (!container) return;
    container.innerHTML = Array(rows).fill(0).map(() => `
        <tr>
            ${Array(6).fill(0).map(() => `
                <td><div style="height:16px;background:var(--border-color);border-radius:4px;animation:pulse 1.5s ease infinite"></div></td>
            `).join('')}
        </tr>
    `).join('');
}

// Initialize theme on every page
document.addEventListener('DOMContentLoaded', () => {
    const theme = initTheme();
    updateThemeButtons(theme);
    initSidebar();
});
