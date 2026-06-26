/**
 * settings.js — Settings page: theme, currency, preferences.
 */

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;
    loadSettings();
    setupSettingsForm();
});

// ================================================================
// Load Settings
// ================================================================
function loadSettings() {
    const theme = localStorage.getItem('et_theme') || 'light';
    const themeSelect = document.getElementById('setting-theme');
    if (themeSelect) themeSelect.value = theme;

    const user = getUser();
    if (user) {
        const currencySelect = document.getElementById('setting-currency');
        if (currencySelect) currencySelect.value = user.currency || 'INR';
    }

    // Update active theme card
    updateThemeCards(theme);
}

// ================================================================
// Theme Cards
// ================================================================
function updateThemeCards(theme) {
    document.querySelectorAll('.theme-card').forEach(card => {
        card.classList.toggle('active', card.dataset.theme === theme);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.theme-card').forEach(card => {
        card.addEventListener('click', () => {
            const theme = card.dataset.theme;
            applyTheme(theme);
            updateThemeCards(theme);
            updateThemeButtons(theme);
            const sel = document.getElementById('setting-theme');
            if (sel) sel.value = theme;
            showToast(`${theme === 'dark' ? '🌙 Dark' : '☀️ Light'} mode activated!`, 'success');
        });
    });
});

// ================================================================
// Settings Form
// ================================================================
function setupSettingsForm() {
    const form = document.getElementById('settings-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const theme = document.getElementById('setting-theme')?.value || 'light';
        const currency = document.getElementById('setting-currency')?.value || 'INR';

        // Apply theme
        applyTheme(theme);
        updateThemeButtons(theme);
        updateThemeCards(theme);

        // Save currency to user profile
        try {
            await apiRequest('/users/profile', {
                method: 'PUT',
                body: JSON.stringify({
                    name: getUser()?.name,
                    phone: '',
                    currency: currency
                })
            });

            // Update local user
            const user = getUser();
            if (user) {
                user.currency = currency;
                localStorage.setItem('et_user', JSON.stringify(user));
            }

            showToast('Settings saved!', 'success');
        } catch (err) {
            showToast('Settings saved locally. Profile update failed: ' + err.message, 'warning');
        }
    });
}
