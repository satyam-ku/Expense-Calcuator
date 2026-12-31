/* FinCaL Auth & User Registry Controller */

let authCheckTimer = null;
let authAvailabilityState = {
    usernameAvailable: null,
    emailAvailable: null
};

function isValidEmailFormat(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim().toLowerCase());
}

function isValidUsernameFormat(username) {
    return /^[a-z0-9._-]{3,24}$/.test(String(username || '').trim().toLowerCase());
}

function isValidPinFormat(pin) {
    return /^\d{4}$/.test(String(pin || '').trim());
}

function isJsonResponse(res) {
    const ct = (res && res.headers && typeof res.headers.get === 'function')
        ? (res.headers.get('content-type') || '')
        : '';
    return ct.toLowerCase().includes('application/json');
}

function isBackendUnavailableResponse(res) {
    if (!res) return true;
    // Static hosts (Netlify/GitHub Pages/etc.) return 404/405/501 or HTML instead of API JSON
    if (res.status === 404 || res.status === 405 || res.status === 501 || res.status === 502 || res.status === 503 || res.status === 504) {
        return true;
    }
    return !isJsonResponse(res);
}

function escapeAuthHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function togglePinVisibility(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    if (btnEl) {
        const icon = btnEl.querySelector('i');
        if (icon) icon.className = isPassword ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye';
    }
}

function setInlineAuthMessage(id, message, type = 'error') {
    const el = document.getElementById(id);
    if (!el) return;
    if (!message) {
        el.innerText = '';
        el.classList.add('hidden');
        return;
    }
    const styles = {
        error: 'rounded-xl bg-red-950/70 border border-red-500/40 text-red-300 text-[11px] font-mono px-3 py-2 text-center',
        success: 'rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono px-3 py-2 text-center',
        info: 'rounded-xl bg-amber-950/70 border border-amber-500/30 text-amber-200 text-[11px] font-mono px-3 py-2 text-center'
    };
    el.className = styles[type] || styles.error;
    el.innerText = message;
    el.classList.remove('hidden');
}

function setFieldStatus(id, message, colorClass = 'text-gray-400') {
    const el = document.getElementById(id);
    if (!el) return;
    if (!message) {
        el.innerText = '';
        el.classList.add('hidden');
        return;
    }
    el.className = `text-[10px] font-mono mt-1 ml-1 ${colorClass}`;
    el.innerText = message;
    el.classList.remove('hidden');
}

function buildLocalUsernameSuggestions(name, email, preferredUsername, limit = 4) {
    const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const cleanSep = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '');
    const yearShort = String(new Date().getFullYear()).slice(-2);

    const taken = new Set(
        (Array.isArray(userRegistry) ? userRegistry : [])
            .map(u => String(u.username || '').trim().toLowerCase())
            .filter(Boolean)
    );

    const parts = String(name || '').trim().toLowerCase().split(/\s+/).map(clean).filter(Boolean);
    const emailLocal = cleanSep(String(email || '').split('@')[0] || '');
    const pref = cleanSep(preferredUsername || '');

    const raw = [];
    if (pref && pref.length >= 3) {
        raw.push(`${pref}_${yearShort}`, `${pref}1`, `${pref}_01`, `${pref}_fin`);
    }
    if (parts.length >= 2) {
        raw.push(`${parts[0]}_${parts[parts.length - 1]}`, `${parts[0]}.${parts[parts.length - 1]}`, `${parts[0]}${parts[parts.length - 1].slice(0, 2)}`);
    } else if (parts.length === 1) {
        raw.push(parts[0], `${parts[0]}_${yearShort}`, `${parts[0]}_fin`, `${parts[0]}01`);
    }
    if (emailLocal && emailLocal.length >= 3) {
        raw.push(emailLocal, `${emailLocal}_${yearShort}`, `${emailLocal}1`);
    }

    const out = [];
    for (const item of raw) {
        const normalized = item.slice(0, 24).replace(/^[._-]+|[._-]+$/g, '');
        if (isValidUsernameFormat(normalized) && !taken.has(normalized) && !out.includes(normalized)) {
            out.push(normalized);
            if (out.length >= limit) break;
        }
    }
    return out;
}

function renderUsernameSuggestions(list) {
    const wrap = document.getElementById('regUsernameSuggestions');
    const chips = document.getElementById('regUsernameChips');
    if (!wrap || !chips) return;

    const cleanList = Array.isArray(list) ? list.filter(Boolean).slice(0, 4) : [];
    if (cleanList.length === 0) {
        chips.innerHTML = '';
        wrap.classList.add('hidden');
        return;
    }

    chips.innerHTML = cleanList.map(s => `
        <button type="button" onclick="applyUsernameSuggestion('${escapeAuthHtml(s)}')" class="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 hover:bg-amber-500 hover:text-black text-[10px] font-mono font-bold transition-all">
            @${escapeAuthHtml(s)}
        </button>
    `).join('');
    wrap.classList.remove('hidden');
}

function applyUsernameSuggestion(suggestion) {
    const input = document.getElementById('regUsername');
    if (!input) return;
    input.value = String(suggestion || '').toLowerCase();
    handleRegUsernameInput();
}

function scheduleAvailabilityCheck() {
    clearTimeout(authCheckTimer);
    authCheckTimer = setTimeout(checkAvailabilityNow, 250);
}

async function checkAvailabilityNow() {
    const nameEl = document.getElementById('regName');
    const emailEl = document.getElementById('regEmail');
    const userEl = document.getElementById('regUsername');
    const name = nameEl ? nameEl.value.trim() : '';
    const email = emailEl ? emailEl.value.trim().toLowerCase() : '';
    const username = userEl ? userEl.value.trim().toLowerCase() : '';

    if (!name && !email && !username) {
        renderUsernameSuggestions([]);
        return;
    }

    // Immediate format checks before server call
    if (email && !isValidEmailFormat(email)) {
        authAvailabilityState.emailAvailable = false;
        setFieldStatus('regEmailStatus', 'Enter a valid email address.', 'text-red-400');
    }
    if (username && !isValidUsernameFormat(username)) {
        authAvailabilityState.usernameAvailable = false;
        setFieldStatus('regUsernameStatus', 'Use 3–24 chars: letters, numbers, ., _, -', 'text-red-400');
    }

    try {
        const params = new URLSearchParams();
        if (name) params.set('name', name);
        if (email && isValidEmailFormat(email)) params.set('email', email);
        if (username && isValidUsernameFormat(username)) params.set('username', username);

        const res = await fetch(`${API_BASE}/api/users/check?${params.toString()}`);
        if (res.ok && isJsonResponse(res)) {
            const data = await res.json();
            if (data.success) {
                if (email && isValidEmailFormat(email)) {
                    authAvailabilityState.emailAvailable = data.emailAvailable;
                    if (data.emailAvailable === true) {
                        setFieldStatus('regEmailStatus', '✓ Email available', 'text-emerald-400');
                    } else if (data.emailAvailable === false) {
                        setFieldStatus('regEmailStatus', '✗ Email is already registered', 'text-red-400');
                    }
                }
                if (username && isValidUsernameFormat(username)) {
                    authAvailabilityState.usernameAvailable = data.usernameAvailable;
                    if (data.usernameAvailable === true) {
                        setFieldStatus('regUsernameStatus', `✓ @${username} is available`, 'text-emerald-400');
                    } else if (data.usernameAvailable === false) {
                        setFieldStatus('regUsernameStatus', `✗ @${username} is taken — pick a suggestion`, 'text-red-400');
                    }
                }
                // Show suggestions when typing name/email, or when username is taken/invalid/short
                const shouldShowSuggestions = (
                    (Array.isArray(data.suggestions) && data.suggestions.length > 0) &&
                    (!username || !isValidUsernameFormat(username) || data.usernameAvailable === false)
                );
                renderUsernameSuggestions(shouldShowSuggestions ? data.suggestions : []);
                return;
            }
        }
    } catch (e) {
        // Fallback to local registry check when offline
    }

    // Offline fallback
    if (email && isValidEmailFormat(email)) {
        const taken = userRegistry.some(u => String(u.email || '').toLowerCase() === email);
        authAvailabilityState.emailAvailable = !taken;
        setFieldStatus('regEmailStatus', taken ? '✗ Email is already registered' : '✓ Email available (offline check)', taken ? 'text-red-400' : 'text-emerald-400');
    }
    if (username && isValidUsernameFormat(username)) {
        const taken = userRegistry.some(u => String(u.username || '').toLowerCase() === username);
        authAvailabilityState.usernameAvailable = !taken;
        setFieldStatus('regUsernameStatus', taken ? `✗ @${username} is taken — pick a suggestion` : `✓ @${username} is available (offline check)`, taken ? 'text-red-400' : 'text-emerald-400');
    }
    const localSuggestions = buildLocalUsernameSuggestions(name, email, username, 4);
    renderUsernameSuggestions((!username || !isValidUsernameFormat(username) || authAvailabilityState.usernameAvailable === false) ? localSuggestions : []);
}

function handleRegNameInput() {
    setInlineAuthMessage('regErrorMsg', '');
    scheduleAvailabilityCheck();
}

function handleRegEmailInput() {
    setInlineAuthMessage('regErrorMsg', '');
    const emailEl = document.getElementById('regEmail');
    const val = emailEl ? emailEl.value.trim().toLowerCase() : '';
    authAvailabilityState.emailAvailable = null;
    if (!val) {
        setFieldStatus('regEmailStatus', '');
    } else if (!isValidEmailFormat(val)) {
        setFieldStatus('regEmailStatus', 'Enter a valid email address.', 'text-amber-300');
    } else {
        setFieldStatus('regEmailStatus', 'Checking email...', 'text-gray-500');
    }
    scheduleAvailabilityCheck();
}

function handleRegUsernameInput() {
    setInlineAuthMessage('regErrorMsg', '');
    const userEl = document.getElementById('regUsername');
    if (!userEl) return;
    const cleaned = userEl.value.toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 24);
    if (userEl.value !== cleaned) userEl.value = cleaned;

    authAvailabilityState.usernameAvailable = null;
    if (!cleaned) {
        setFieldStatus('regUsernameStatus', '');
    } else if (!isValidUsernameFormat(cleaned)) {
        setFieldStatus('regUsernameStatus', 'Minimum 3 characters required.', 'text-amber-300');
    } else {
        setFieldStatus('regUsernameStatus', 'Checking username...', 'text-gray-500');
    }
    scheduleAvailabilityCheck();
}

function handleRegPinInput(el) {
    if (el) {
        el.value = el.value.replace(/\D/g, '').slice(0, 4);
    }
    setInlineAuthMessage('regErrorMsg', '');
    const pinEl = document.getElementById('regPin');
    const confirmEl = document.getElementById('regConfirmPin');
    const pin = pinEl ? pinEl.value.trim() : '';
    const confirmPin = confirmEl ? confirmEl.value.trim() : '';

    if (!pin && !confirmPin) {
        setFieldStatus('regPinStatus', '');
    } else if (pin.length < 4) {
        setFieldStatus('regPinStatus', 'PIN must be exactly 4 digits.', 'text-amber-300');
    } else if (!confirmPin) {
        setFieldStatus('regPinStatus', 'Re-enter your 4-digit PIN to confirm.', 'text-gray-400');
    } else if (pin !== confirmPin) {
        setFieldStatus('regPinStatus', '✗ PINs do not match.', 'text-red-400');
    } else {
        setFieldStatus('regPinStatus', '✓ 4-digit PIN confirmed.', 'text-emerald-400');
    }
}

function renderAuthScreen() {
    const appView = document.getElementById('app-view');
    if (appView) appView.classList.add('view-hidden');

    const loginView = document.getElementById('login-view');
    if (loginView) {
        loginView.style.display = 'flex';
        loginView.classList.remove('view-hidden');
    }

    if (location.hash === '#/register' || userRegistry.length === 0) {
        showRegister();
    } else {
        showLogin();
    }
}

function showRegister() {
    if (!location.hash.includes('register')) {
        location.hash = '#/register';
    }
    const loginAuth = document.getElementById('login-auth');
    const loginReg = document.getElementById('login-register');
    if (loginAuth) loginAuth.classList.add('view-hidden');
    if (loginReg) loginReg.classList.remove('view-hidden');
    setInlineAuthMessage('regErrorMsg', '');
    setInlineAuthMessage('authErrorMsg', '');
}

function showLogin() {
    if (!location.hash.includes('login') && location.hash !== '' && location.hash !== '#/') {
        location.hash = '#/login';
    }
    const loginReg = document.getElementById('login-register');
    const loginAuth = document.getElementById('login-auth');
    if (loginReg) loginReg.classList.add('view-hidden');
    if (loginAuth) loginAuth.classList.remove('view-hidden');
    setInlineAuthMessage('authErrorMsg', '');
    setInlineAuthMessage('regErrorMsg', '');
}

function triggerShake(el) {
    if (!el) return;
    el.classList.remove('animate-shake');
    void el.offsetWidth;
    el.classList.add('animate-shake');
    setTimeout(() => el.classList.remove('animate-shake'), 400);
}

function upsertLocalRegistryUser(user) {
    if (!user || !user.id) return;
    const idx = userRegistry.findIndex(u => u.id === user.id);
    const safeRecord = {
        id: user.id,
        name: user.name,
        username: user.username || '',
        email: user.email || ''
    };
    if (idx >= 0) {
        userRegistry[idx] = { ...userRegistry[idx], ...safeRecord };
    } else {
        userRegistry.push(safeRecord);
    }
    localStorage.setItem('neonFlux_registry', JSON.stringify(userRegistry));
}

async function registerUser() {
    const nameEl = document.getElementById('regName');
    const emailEl = document.getElementById('regEmail');
    const userEl = document.getElementById('regUsername');
    const pinEl = document.getElementById('regPin');
    const confirmEl = document.getElementById('regConfirmPin');
    const submitBtn = document.getElementById('btnRegisterSubmit');
    if (!nameEl || !emailEl || !userEl || !pinEl || !confirmEl) return;

    const name = nameEl.value.trim();
    const email = emailEl.value.trim().toLowerCase();
    const username = userEl.value.trim().toLowerCase();
    const pin = pinEl.value.trim();
    const confirmPin = confirmEl.value.trim();

    setInlineAuthMessage('regErrorMsg', '');

    if (!name || name.length < 2) {
        setInlineAuthMessage('regErrorMsg', 'Please enter your full name.');
        triggerShake(nameEl);
        nameEl.focus();
        return;
    }
    if (!isValidEmailFormat(email)) {
        setInlineAuthMessage('regErrorMsg', 'Please enter a valid email address.');
        triggerShake(emailEl);
        emailEl.focus();
        return;
    }
    if (!isValidUsernameFormat(username)) {
        setInlineAuthMessage('regErrorMsg', 'Username must be 3–24 characters (letters, numbers, ., _, -).');
        renderUsernameSuggestions(buildLocalUsernameSuggestions(name, email, username, 4));
        triggerShake(userEl);
        userEl.focus();
        return;
    }
    if (!isValidPinFormat(pin)) {
        setInlineAuthMessage('regErrorMsg', 'Set PIN must be exactly 4 digits.');
        triggerShake(pinEl);
        pinEl.focus();
        return;
    }
    if (pin !== confirmPin) {
        setInlineAuthMessage('regErrorMsg', 'PIN and Reconfirm PIN do not match.');
        triggerShake(confirmEl);
        confirmEl.focus();
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Creating Account...';
    }

    const completeLocalRegister = async () => {
        if (userRegistry.some(u => String(u.email || '').toLowerCase() === email)) {
            setInlineAuthMessage('regErrorMsg', 'This email is already registered.');
            setFieldStatus('regEmailStatus', '✗ Email is already registered', 'text-red-400');
            triggerShake(emailEl);
            return;
        }
        if (userRegistry.some(u => String(u.username || '').toLowerCase() === username)) {
            setInlineAuthMessage('regErrorMsg', 'This username is already taken.');
            setFieldStatus('regUsernameStatus', '✗ Username is taken — pick a suggestion', 'text-red-400');
            renderUsernameSuggestions(buildLocalUsernameSuggestions(name, email, username, 4));
            triggerShake(userEl);
            return;
        }
        const newUser = { id: 'u_' + Date.now(), name, email, username, pin };
        userRegistry.push(newUser);
        localStorage.setItem('neonFlux_registry', JSON.stringify(userRegistry));
        currentUser = { id: newUser.id, name: newUser.name, email: newUser.email, username: newUser.username };
        if (typeof updateDbStatus === 'function') updateDbStatus(false, 'Local Cache');
        nameEl.value = '';
        emailEl.value = '';
        userEl.value = '';
        pinEl.value = '';
        confirmEl.value = '';
        renderUsernameSuggestions([]);
        setFieldStatus('regEmailStatus', '');
        setFieldStatus('regUsernameStatus', '');
        setFieldStatus('regPinStatus', '');
        await loadApp();
    };

    try {
        const res = await fetch(`${API_BASE}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, username, pin, confirmPin })
        });

        // Static host (e.g. Netlify) or offline proxy returned 404/405/HTML instead of backend JSON
        if (isBackendUnavailableResponse(res)) {
            await completeLocalRegister();
            return;
        }

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.user) {
            upsertLocalRegistryUser(data.user);
            currentUser = data.user;
            nameEl.value = '';
            emailEl.value = '';
            userEl.value = '';
            pinEl.value = '';
            confirmEl.value = '';
            renderUsernameSuggestions([]);
            setFieldStatus('regEmailStatus', '');
            setFieldStatus('regUsernameStatus', '');
            setFieldStatus('regPinStatus', '');
            await loadApp();
            return;
        }

        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
            renderUsernameSuggestions(data.suggestions);
        }
        setInlineAuthMessage('regErrorMsg', data.error || 'Registration failed. Please check your details.');
        if (data.field === 'email') {
            setFieldStatus('regEmailStatus', '✗ Email is already registered', 'text-red-400');
            triggerShake(emailEl);
        } else if (data.field === 'username') {
            setFieldStatus('regUsernameStatus', '✗ Username is taken — pick a suggestion', 'text-red-400');
            triggerShake(userEl);
        }
    } catch (e) {
        // Network error / offline fallback registration
        await completeLocalRegister();
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Create Account';
        }
    }
}

async function authenticateUser() {
    const idField = document.getElementById('authIdentifier');
    const pinField = document.getElementById('authPin');
    const submitBtn = document.getElementById('btnLoginSubmit');
    if (!idField || !pinField) return;

    const identifier = idField.value.trim().toLowerCase();
    const pin = pinField.value.trim();

    setInlineAuthMessage('authErrorMsg', '');

    if (!identifier) {
        setInlineAuthMessage('authErrorMsg', 'Enter your username or email.');
        triggerShake(idField);
        idField.focus();
        return;
    }
    if (!isValidPinFormat(pin)) {
        setInlineAuthMessage('authErrorMsg', 'Enter your 4-digit PIN.');
        triggerShake(pinField);
        pinField.focus();
        return;
    }

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Verifying...';
    }

    const completeLocalLogin = async () => {
        const user = userRegistry.find(u => {
            const matchId = (
                String(u.email || '').toLowerCase() === identifier ||
                String(u.username || '').toLowerCase() === identifier ||
                (!u.username && String(u.name || '').toLowerCase() === identifier)
            );
            return matchId && u.pin && String(u.pin) === pin;
        });

        if (user) {
            currentUser = { id: user.id, name: user.name, username: user.username || '', email: user.email || '' };
            if (typeof updateDbStatus === 'function') updateDbStatus(false, 'Local Cache');
            pinField.value = '';
            setInlineAuthMessage('authErrorMsg', '');
            await loadApp();
        } else {
            setInlineAuthMessage('authErrorMsg', 'Account not found or incorrect PIN (Local Cache).');
            triggerShake(pinField);
            pinField.value = '';
        }
    };

    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier, pin })
        });

        // Static host (e.g. Netlify) or offline proxy returned 404/405/HTML instead of backend JSON
        if (isBackendUnavailableResponse(res)) {
            await completeLocalLogin();
            return;
        }

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.user) {
            upsertLocalRegistryUser(data.user);
            currentUser = data.user;
            pinField.value = '';
            setInlineAuthMessage('authErrorMsg', '');
            await loadApp();
            return;
        }

        setInlineAuthMessage('authErrorMsg', data.error || 'Invalid credentials.');
        triggerShake(pinField);
        pinField.value = '';
    } catch (e) {
        // Network error / offline fallback login
        await completeLocalLogin();
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = 'Unlock Dashboard';
        }
    }
}

async function loadApp() {
    const loginView = document.getElementById('login-view');
    if (loginView) {
        loginView.style.display = 'none';
        loginView.classList.add('view-hidden');
    }

    const appView = document.getElementById('app-view');
    if (appView) appView.classList.remove('view-hidden');

    const userHeader = document.getElementById('headerUsername');
    if (userHeader) {
        userHeader.innerText = currentUser.name;
        userHeader.title = currentUser.username
            ? `@${currentUser.username}${currentUser.email ? ` • ${currentUser.email}` : ''}`
            : currentUser.name;
    }

    await loadData();
    if (!location.hash.startsWith('#/expenses') && !location.hash.startsWith('#/people') && !location.hash.startsWith('#/notes')) {
        location.hash = '#/expenses';
    } else {
        if (typeof handleRoute === 'function') handleRoute();
    }
}

async function logout() {
    if (await customConfirm("Logout", "Are you sure you want to exit?")) {
        currentUser = null;
        const appView = document.getElementById('app-view');
        if (appView) appView.classList.add('view-hidden');
        location.hash = '#/login';
        renderAuthScreen();
    }
}
