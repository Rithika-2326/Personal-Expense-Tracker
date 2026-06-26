/**
 * auth.js — Login and Registration page logic.
 * Handles form submission, validation, and redirect on success.
 */

document.addEventListener('DOMContentLoaded', () => {
    // If already logged in, go to dashboard
    if (getToken()) {
        window.location.href = 'dashboard.html';
        return;
    }

    setupLoginForm();
    setupRegisterForm();
    setupPasswordToggle();
    setupPasswordStrength();
});

// ================================================================
// Login Form
// ================================================================
function setupLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        let valid = true;
        if (!email) { showFieldError('email', 'Email is required'); valid = false; }
        else if (!/\S+@\S+\.\S+/.test(email)) { showFieldError('email', 'Invalid email format'); valid = false; }
        if (!password) { showFieldError('password', 'Password is required'); valid = false; }
        if (!valid) return;

        setSubmitting(true, 'login-btn', 'Signing in…');

        try {
            const data = await apiRequest('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password })
            });

            setAuth(data.token, {
                id: data.id,
                name: data.name,
                email: data.email,
                role: data.role
            });

            showToast(`Welcome back, ${data.name}! 👋`, 'success');
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
        } catch (err) {
            showToast(err.message, 'danger');
        } finally {
            setSubmitting(false, 'login-btn', '<i class="fas fa-sign-in-alt"></i> Sign In');
        }
    });
}

// ================================================================
// Register Form
// ================================================================
function setupRegisterForm() {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearErrors();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirm-password').value;
        const phone = document.getElementById('phone')?.value.trim() || '';

        let valid = true;
        if (!name || name.length < 2) { showFieldError('name', 'Name must be at least 2 characters'); valid = false; }
        if (!email || !/\S+@\S+\.\S+/.test(email)) { showFieldError('email', 'Valid email is required'); valid = false; }
        if (!password || password.length < 6) { showFieldError('password', 'Password must be at least 6 characters'); valid = false; }
        if (password !== confirm) { showFieldError('confirm-password', 'Passwords do not match'); valid = false; }
        if (!valid) return;

        setSubmitting(true, 'register-btn', 'Creating Account…');

        try {
            const data = await apiRequest('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ name, email, password, phone })
            });

            setAuth(data.token, { id: data.id, name: data.name, email: data.email, role: data.role });
            showToast(`Account created! Welcome, ${data.name}! 🎉`, 'success');
            setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
        } catch (err) {
            showToast(err.message, 'danger');
        } finally {
            setSubmitting(false, 'register-btn', '<i class="fas fa-user-plus"></i> Create Account');
        }
    });
}

// ================================================================
// Password Visibility Toggle
// ================================================================
function setupPasswordToggle() {
    document.querySelectorAll('.password-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.target;
            const input = document.getElementById(targetId);
            if (!input) return;
            const isText = input.type === 'text';
            input.type = isText ? 'password' : 'text';
            btn.querySelector('i').className = `fas ${isText ? 'fa-eye' : 'fa-eye-slash'}`;
        });
    });
}

// ================================================================
// Password Strength Indicator
// ================================================================
function setupPasswordStrength() {
    const pwdInput = document.getElementById('password');
    const strengthBar = document.getElementById('strength-bar');
    const strengthText = document.getElementById('strength-text');

    if (!pwdInput || !strengthBar) return;

    pwdInput.addEventListener('input', () => {
        const pwd = pwdInput.value;
        const score = calcStrength(pwd);
        const levels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
        const colors = ['', '#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
        const widths = ['0%', '25%', '50%', '75%', '100%'];

        strengthBar.style.width = widths[score];
        strengthBar.style.background = colors[score];
        if (strengthText) {
            strengthText.textContent = score > 0 ? `${levels[score]} password` : '';
            strengthText.style.color = colors[score];
        }
    });
}

function calcStrength(pwd) {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 10) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
    return Math.min(score, 4);
}

// ================================================================
// Form Helpers
// ================================================================
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (field) {
        field.classList.add('error');
        const err = field.parentElement.querySelector('.form-error');
        if (err) err.textContent = message;
        else {
            const div = document.createElement('div');
            div.className = 'form-error';
            div.textContent = message;
            field.parentElement.appendChild(div);
        }
    }
}

function clearErrors() {
    document.querySelectorAll('.form-control.error').forEach(el => el.classList.remove('error'));
    document.querySelectorAll('.form-error').forEach(el => el.textContent = '');
}

function setSubmitting(submitting, btnId, label) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = submitting;
    btn.innerHTML = submitting
        ? `<span class="spinner spinner-sm"></span> ${label}`
        : label;
}
