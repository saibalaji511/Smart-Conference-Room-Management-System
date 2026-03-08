// ===== APP ENTRY POINT =====
document.addEventListener('DOMContentLoaded', () => {
    initStore();
    const user = initAuth();

    if (user) { showApp(); }
    else { showLogin(); }

    // ===== AUTH TABS (Login / Register toggle) =====
    document.querySelectorAll('#auth-tabs .tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#auth-tabs .tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            if (tab.dataset.tab === 'login') {
                document.getElementById('login-form').classList.remove('hidden');
                document.getElementById('register-form').classList.add('hidden');
            } else {
                document.getElementById('login-form').classList.add('hidden');
                document.getElementById('register-form').classList.remove('hidden');
                // Populate offices dropdown in register form
                const offSel = document.getElementById('reg-office');
                if (offSel && offSel.options.length === 0) {
                    getOffices().forEach(o => {
                        const opt = document.createElement('option');
                        opt.value = o.id;
                        opt.textContent = o.name.split('—')[0].trim();
                        offSel.appendChild(opt);
                    });
                }
            }
        });
    });

    // ===== LOGIN FORM (Firebase Auth) =====
    document.getElementById('login-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;

        if (!email) { showToast('Enter your email address', 'warning'); return; }
        if (!pw) { showToast('Enter your password', 'warning'); return; }

        const loginBtn = document.getElementById('login-btn');
        loginBtn.disabled = true; loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in…';

        const result = await firebaseLogin(email, pw);
        loginBtn.disabled = false; loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';

        if (result.error) {
            showToast(result.error, 'error');
            return;
        }

        doLogin(result.user);
        showApp();
        showToast(`Welcome back, ${result.user.name}!`, 'success');
    });

    // ===== GOOGLE LOGIN =====
    // ===== FORGOT PASSWORD =====
    document.getElementById('forgot-password-link')?.addEventListener('click', (e) => {
        e.preventDefault();
        const form = document.getElementById('forgot-password-form');
        form.classList.toggle('hidden');
        const emailInput = document.getElementById('forgot-email');
        const loginEmail = document.getElementById('login-email').value.trim();
        if (loginEmail && emailInput) emailInput.value = loginEmail;
        if (!form.classList.contains('hidden')) emailInput?.focus();
    });

    document.getElementById('forgot-send-btn')?.addEventListener('click', async () => {
        const email = document.getElementById('forgot-email').value.trim();
        const statusEl = document.getElementById('forgot-status');
        const btn = document.getElementById('forgot-send-btn');

        if (!email) { showToast('Please enter your email address', 'warning'); return; }

        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending…';
        statusEl.style.display = 'none';

        try {
            await firebaseAuth.sendPasswordResetEmail(email);
            statusEl.style.display = 'block';
            statusEl.style.color = 'var(--color-success)';
            statusEl.innerHTML = '<i class="fas fa-check-circle"></i> Password reset email sent! Check your inbox (and spam folder).';
            showToast('Password reset email sent!', 'success');
        } catch (err) {
            statusEl.style.display = 'block';
            statusEl.style.color = 'var(--color-error)';
            const msg = err.message?.replace('Firebase: ', '') || 'Failed to send reset email';
            statusEl.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
            showToast(msg, 'error');
        }

        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reset Link';
    });

    // ===== GOOGLE LOGIN =====
    document.getElementById('google-login-btn')?.addEventListener('click', async () => {
        const btn = document.getElementById('google-login-btn');
        btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in with Google…';
        const result = await firebaseGoogleLogin();
        if (result.pending) {
            // Redirect mode — page will reload, nothing more to do
            return;
        }
        btn.disabled = false; btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg> Sign in with Google';
        if (result.error) {
            showToast(result.error, 'error');
            return;
        }

        // New Google user → show role selection
        if (result.needsRole) {
            _showGoogleRoleModal(result.user);
            return;
        }

        doLogin(result.user);
        showApp();
        showToast(`Welcome back, ${result.user.name}!`, 'success');
    });

    // ===== GOOGLE REGISTER =====
    document.getElementById('google-register-btn')?.addEventListener('click', async () => {
        const btn = document.getElementById('google-register-btn');
        btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing up with Google…';
        const result = await firebaseGoogleLogin();
        if (result.pending) {
            return; // redirect mode — page will reload
        }
        btn.disabled = false; btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg> Sign up with Google';
        if (result.error) {
            showToast(result.error, 'error');
            return;
        }

        // New Google user → show role selection
        if (result.needsRole) {
            _showGoogleRoleModal(result.user);
            return;
        }

        doLogin(result.user);
        showApp();
        showToast(`Welcome back, ${result.user.name}!`, 'success');
    });

    // ===== REGISTER FORM (Firebase Auth) =====
    document.getElementById('register-form')?.addEventListener('submit', async e => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const mobile = document.getElementById('reg-mobile').value.trim();
        const dept = document.getElementById('reg-dept').value;
        const office = document.getElementById('reg-office').value;
        const pw = document.getElementById('reg-password').value;
        const confirm = document.getElementById('reg-confirm').value;

        if (!name || name.length < 2) { showToast('Enter your full name', 'warning'); return; }
        if (!email || !email.includes('@')) { showToast('Enter a valid email address', 'warning'); return; }
        if (mobile && (mobile.length < 10 || !/^\d+$/.test(mobile))) { showToast('Enter a valid mobile number (10+ digits)', 'warning'); return; }
        if (pw.length < 6) { showToast('Password must be at least 6 characters', 'warning'); return; }
        if (pw !== confirm) { showToast('Passwords do not match', 'error'); return; }

        const regBtn = e.target.querySelector('button[type="submit"]');
        regBtn.disabled = true; regBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account…';

        const result = await firebaseRegister(email, pw, {
            name, mobile, department: dept, office,
            role: document.getElementById('reg-role')?.value || 'employee'
        });

        regBtn.disabled = false; regBtn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';

        if (result.error) {
            showToast(result.error, 'error');
            return;
        }

        // Auto-login after registration
        doLogin(result.user);
        showApp();
        showToast(`Welcome, ${result.user.name}! Account created successfully.`, 'success');
    });

    // ===== LOGOUT =====
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
        await firebaseLogout();
        if (sigInt) clearInterval(sigInt);
        showLogin();
        window.location.hash = '';
        showToast('Logged out', 'info');
    });

    // ===== MOBILE MENU =====
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });
    document.addEventListener('click', e => {
        const sb = document.getElementById('sidebar');
        const mb = document.getElementById('mobile-menu-btn');
        if (sb?.classList.contains('open') && !sb.contains(e.target) && e.target !== mb && !mb?.contains(e.target)) {
            sb.classList.remove('open');
        }
    });

    // ===== NOTIFICATIONS =====
    document.getElementById('notif-btn')?.addEventListener('click', () => {
        const p = document.getElementById('notif-panel');
        p.classList.toggle('hidden');
        if (!p.classList.contains('hidden')) renderNotifs();
    });
    document.getElementById('notif-close')?.addEventListener('click', () => {
        document.getElementById('notif-panel').classList.add('hidden');
    });

    // Modal overlay click
    document.getElementById('modal-overlay')?.addEventListener('click', e => {
        if (e.target.id === 'modal-overlay') closeModal();
    });

    on('notif', updateBadge);

    // Auto-release check every minute
    setInterval(() => autoRelease(), 60000);
});

function showLogin() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    // Reset forms
    document.getElementById('login-form')?.reset();
    document.getElementById('register-form')?.reset();
    // Show login tab by default
    document.getElementById('login-form')?.classList.remove('hidden');
    document.getElementById('register-form')?.classList.add('hidden');
    document.querySelectorAll('#auth-tabs .tab').forEach((t, i) => {
        t.classList.toggle('active', i === 0);
    });
    // Populate offices for register form
    const offSel = document.getElementById('reg-office');
    if (offSel) {
        offSel.innerHTML = '';
        getOffices().forEach(o => {
            const opt = document.createElement('option');
            opt.value = o.id;
            opt.textContent = o.name.split('—')[0].trim();
            offSel.appendChild(opt);
        });
    }
}

function showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    _routes = {
        '/dashboard': viewDashboard,
        '/booking': viewBooking,
        '/rooms': viewRooms,
        '/calendar': viewCalendar,
        '/signage': viewSignage,
        '/checkin': viewCheckin,
        '/analytics': viewAnalytics,
        '/admin': viewAdmin,
        '/profile': viewProfile,
        '/floorplan': viewFloorPlan,
        '/facescan': viewFaceScan,
        '/spreadsheet': viewSpreadsheet,
    };
    window.addEventListener('hashchange', handleRoute);
    handleRoute();
    updateBadge();

    // Start reminder service and auto-release
    startReminderService();
    setInterval(() => autoRelease(), 60000);
}

function updateBadge() {
    const u = curUser(); if (!u) return;
    const c = getUnreadCount(u.id);
    const b = document.getElementById('notif-badge');
    if (b) { b.textContent = c; b.style.display = c > 0 ? 'flex' : 'none'; }
}

function renderNotifs() {
    const u = curUser(); if (!u) return;
    const ns = getNotifs(u.id), list = document.getElementById('notif-list');
    const ti = { booking: { i: 'fa-calendar-check', bg: 'rgba(232,101,45,.15)', c: 'var(--brand-orange)' }, reminder: { i: 'fa-bell', bg: 'rgba(251,191,36,.15)', c: 'var(--color-warning)' }, checkin: { i: 'fa-user-check', bg: 'rgba(34,197,94,.15)', c: 'var(--color-success)' }, release: { i: 'fa-door-open', bg: 'rgba(239,68,68,.15)', c: 'var(--color-error)' } };
    if (!list) return;
    list.innerHTML = ns.length === 0
        ? '<div style="text-align:center;padding:var(--space-xl);color:var(--text-muted)"><i class="fas fa-bell-slash" style="font-size:2rem;margin-bottom:8px;display:block;opacity:.3"></i>No notifications</div>'
        : `<div style="padding:4px var(--space-md)"><button class="btn btn-ghost btn-sm" style="width:100%" onclick="markAllRead('${u.id}');renderNotifs();updateBadge();"><i class="fas fa-check-double"></i> Mark all read</button></div>`
        + ns.map(n => {
            const t = ti[n.type] || ti.booking;
            const d = (Date.now() - new Date(n.time)) / 1000;
            const ago = d < 60 ? 'Just now' : d < 3600 ? `${Math.floor(d / 60)}m` : d < 86400 ? `${Math.floor(d / 3600)}h` : `${Math.floor(d / 86400)}d`;
            return `<div class="notif-item ${n.read ? '' : 'unread'}" onclick="markNotifRead('${n.id}');this.classList.remove('unread');updateBadge();"><div class="notif-icon" style="background:${t.bg};color:${t.c}"><i class="fas ${t.i}"></i></div><div class="notif-body"><div class="notif-title">${n.title}</div><div class="notif-desc">${n.message}</div><div class="notif-time">${ago} ago</div></div></div>`;
        }).join('');
}

// ===== GOOGLE ROLE SELECTION MODAL =====
function _showGoogleRoleModal(pendingUser) {
    const roles = [
        { id: 'admin', label: 'Admin', icon: 'fa-shield-alt', color: '#ef4444', bg: 'rgba(239,68,68,.1)', border: 'rgba(239,68,68,.3)', desc: 'Full system access, manage users & settings' },
        { id: 'manager', label: 'Manager', icon: 'fa-crown', color: '#3b82f6', bg: 'rgba(59,130,246,.1)', border: 'rgba(59,130,246,.3)', desc: 'Book rooms, manage teams & reports' },
        { id: 'employee', label: 'Employee', icon: 'fa-user', color: '#22c55e', bg: 'rgba(34,197,94,.1)', border: 'rgba(34,197,94,.3)', desc: 'Book rooms, check in to meetings' }
    ];

    openModal(`
    <div class="modal-header">
        <h3><i class="fas fa-user-tag" style="color:var(--brand-orange);margin-right:8px"></i>Select Your Role</h3>
    </div>
    <div style="padding:0 0 var(--space-sm)">
        <p style="color:var(--text-secondary);font-size:var(--fs-sm);margin:0 0 var(--space-md)">
            Welcome, <strong>${pendingUser.name}</strong>! Choose your role to complete registration.
        </p>
        ${pendingUser.photoURL ? `<div style="text-align:center;margin-bottom:var(--space-md)">
            <img src="${pendingUser.photoURL}" style="width:64px;height:64px;border-radius:50%;border:3px solid var(--border-color)" />
            <div style="font-size:var(--fs-xs);color:var(--text-muted);margin-top:4px">${pendingUser.email}</div>
        </div>` : ''}
        <div style="display:flex;flex-direction:column;gap:10px">
            ${roles.map(r => `
                <button class="btn" id="grole-${r.id}" style="display:flex;align-items:center;gap:12px;padding:14px 16px;background:${r.bg};border:2px solid ${r.border};border-radius:var(--border-radius);cursor:pointer;text-align:left;transition:all .2s"
                    onmouseover="this.style.transform='translateX(4px)';this.style.boxShadow='0 4px 12px ${r.border}'" 
                    onmouseout="this.style.transform='none';this.style.boxShadow='none'">
                    <div style="width:40px;height:40px;border-radius:50%;background:${r.bg};display:flex;align-items:center;justify-content:center;flex-shrink:0;border:2px solid ${r.border}">
                        <i class="fas ${r.icon}" style="color:${r.color};font-size:1rem"></i>
                    </div>
                    <div>
                        <div style="font-weight:600;color:var(--text-primary);font-size:var(--fs-base)">${r.label}</div>
                        <div style="font-size:var(--fs-xs);color:var(--text-muted)">${r.desc}</div>
                    </div>
                </button>
            `).join('')}
        </div>
    </div>
    `, { size: 'sm' });

    // Attach click handlers to role buttons
    roles.forEach(r => {
        document.getElementById(`grole-${r.id}`)?.addEventListener('click', async () => {
            const btn = document.getElementById(`grole-${r.id}`);
            btn.disabled = true;
            btn.style.opacity = '0.6';
            btn.querySelector('div > div:first-child').innerHTML = `<i class="fas fa-spinner fa-spin"></i> Setting up as ${r.label}…`;

            pendingUser.role = r.id;

            try {
                await saveGoogleUserRole(pendingUser);
                closeModal();
                doLogin(pendingUser);
                showApp();
                showToast(`Welcome, ${pendingUser.name}! Signed in as ${r.label}.`, 'success');
            } catch (err) {
                showToast('Failed to save role: ' + err.message, 'error');
                btn.disabled = false;
                btn.style.opacity = '1';
            }
        });
    });
}
