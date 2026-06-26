/**
 * profile.js — User profile view and update, password change.
 */

document.addEventListener('DOMContentLoaded', async () => {
    if (!requireAuth()) return;
    await loadProfile();
    setupProfileForm();
    setupPasswordForm();
});

// ================================================================
// Load Profile
// ================================================================
async function loadProfile() {
    try {
        const profile = await apiRequest('/users/profile');
        if (!profile) return;

        // Populate display
        setValue('profile-name', profile.name);
        setValue('profile-email', profile.email);
        setValue('profile-phone', profile.phone || '—');
        setValue('profile-currency', profile.currency || 'INR');
        setValue('profile-role', profile.role);
        setValue('profile-joined', profile.createdAt ? formatDate(profile.createdAt) : '—');
        setValue('profile-avatar-letter', (profile.name || 'U').charAt(0).toUpperCase());

        // Populate form
        setField('edit-name', profile.name);
        setField('edit-phone', profile.phone || '');
        setField('edit-currency', profile.currency || 'INR');

    } catch (err) {
        showToast('Failed to load profile: ' + err.message, 'danger');
    }
}

// ================================================================
// Profile Update Form
// ================================================================
function setupProfileForm() {
    const form = document.getElementById('profile-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('edit-name').value.trim();
        const phone = document.getElementById('edit-phone').value.trim();
        const currency = document.getElementById('edit-currency').value;

        if (!name || name.length < 2) { showToast('Name must be at least 2 characters.', 'warning'); return; }

        const btn = document.getElementById('profile-save-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner spinner-sm"></span> Saving…';

        try {
            await apiRequest('/users/profile', { method: 'PUT', body: JSON.stringify({ name, phone, currency }) });

            // Update local user data
            const user = getUser();
            if (user) {
                user.name = name;
                user.currency = currency;
                localStorage.setItem('et_user', JSON.stringify(user));
            }

            showToast('Profile updated successfully!', 'success');
            await loadProfile();
        } catch (err) {
            showToast('Error: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
        }
    });
}

// ================================================================
// Password Change Form
// ================================================================
function setupPasswordForm() {
    const form = document.getElementById('password-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const oldPassword = document.getElementById('old-password').value;
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-new-password').value;

        if (!oldPassword) { showToast('Enter your current password.', 'warning'); return; }
        if (newPassword.length < 6) { showToast('New password must be at least 6 characters.', 'warning'); return; }
        if (newPassword !== confirmPassword) { showToast('Passwords do not match.', 'danger'); return; }

        const btn = document.getElementById('password-save-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner spinner-sm"></span> Changing…';

        try {
            await apiRequest('/users/change-password', {
                method: 'POST',
                body: JSON.stringify({ oldPassword, newPassword })
            });
            showToast('Password changed successfully!', 'success');
            form.reset();
        } catch (err) {
            showToast('Error: ' + err.message, 'danger');
        } finally {
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-lock"></i> Change Password';
        }
    });
}

// ================================================================
// Helpers
// ================================================================
function setValue(id, val) { const el = document.getElementById(id); if (el) el.textContent = val; }
function setField(id, val) { const el = document.getElementById(id); if (el) el.value = val; }
