/* FinCaL Auth & User Registry Controller */

let authCheckTimer = null;
let authAvailabilityState = {
    usernameAvailable: null,
    emailAvailable: null
};
let selectedProfileId = null;
let isManagingProfiles = false;

const SAVED_PROFILES_KEY = 'neonFlux_savedProfiles';

function getSavedProfiles() {
    try {
        const raw = localStorage.getItem(SAVED_PROFILES_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter(p => p && p.id && p.name) : [];
    } catch (e) {
        return [];
    }
}

function getProfileInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return String(parts[0] || 'U').slice(0, 2).toUpperCase();
}

function getProfileGradIndex(seed) {
    const str = String(seed || 'u');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 31 + str.charCodeAt(i)) % 6;
    }
    return Math.abs(hash) % 6;
}

function rememberProfile(user) {
    if (!user || !user.id || !user.name) return;
    const profiles = getSavedProfiles().filter(p => {
        if (String(p.id) === String(user.id)) return false;
        if (user.username && p.username && String(p.username).toLowerCase() === String(user.username).toLowerCase()) return false;
        if (user.email && p.email && String(p.email).toLowerCase() === String(user.email).toLowerCase()) return false;
        return true;
    });

    const entry = {
        id: user.id,
        name: user.name,
        username: user.username || '',
        email: user.email || '',
        grad: getProfileGradIndex(user.username || user.email || user.id),
        lastUsed: Date.now()
    };

    profiles.unshift(entry);
    localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(profiles.slice(0, 8)));
}

function removeSavedProfile(profileId, event) {
    if (event) event.stopPropagation();
    const updated = getSavedProfiles().filter(p => String(p.id) !== String(profileId));
    localStorage.setItem(SAVED_PROFILES_KEY, JSON.stringify(updated));
    if (updated.length === 0) {
        isManagingProfiles = false;
        showLoginFormDirect();
        return;
    }
    renderSavedProfilesGrid();
}

function toggleManageProfiles() {
    isManagingProfiles = !isManagingProfiles;
    const btn = document.getElementById('btnToggleManageProfiles');
    if (btn) btn.innerText = isManagingProfiles ? 'Done' : 'Manage';
    renderSavedProfilesGrid();
}

function hideAllAuthSubViews() {
    ['login-profiles', 'login-profile-pin', 'login-auth', 'login-register'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.add('view-hidden');
    });
}

function renderSavedProfilesGrid() {
    const grid = document.getElementById('savedProfilesGrid');
    if (!grid) return;
    const profiles = getSavedProfiles();

    const tilesHtml = profiles.map(p => {
        const initials = escapeAuthHtml(getProfileInitials(p.name));
        const gradIdx = (typeof p.grad === 'number' && p.grad >= 0 && p.grad <= 5)
            ? p.grad
            : getProfileGradIndex(p.username || p.email || p.id);
        const handle = p.username ? `@${p.username}` : (p.email ? p.email.split('@')[0] : 'Local');
        const safeId = escapeAuthHtml(String(p.id)).replace(/'/g, "\\'");

        return `
            <div onclick="${isManagingProfiles ? '' : `selectProfileForPin('${safeId}')`}" class="profile-tile ${isManagingProfiles ? 'opacity-90' : ''}">
                ${isManagingProfiles ? `<button type="button" onclick="removeSavedProfile('${safeId}', event)" title="Remove from this device" class="profile-remove-badge"><i class="fa-solid fa-xmark"></i></button>` : ''}
                <div class="profile-avatar profile-grad-${gradIdx}">${initials}</div>
                <div class="text-center w-full px-1">
                    <p class="text-xs font-bold text-white truncate">${escapeAuthHtml(p.name)}</p>
                    <p class="text-[10px] text-amber-400/80 font-mono truncate">${escapeAuthHtml(handle)}</p>
                </div>
            </div>
        `;
    }).join('');

    const addTileHtml = `
        <div onclick="showRegister()" class="profile-tile">
            <div class="profile-avatar profile-avatar-add">
                <i class="fa-solid fa-plus text-xl"></i>
            </div>
            <div class="text-center w-full px-1">
                <p class="text-xs font-bold text-amber-300 truncate">Add Profile</p>
                <p class="text-[10px] text-gray-500 font-mono truncate">New Account</p>
            </div>
        </div>
    `;

    grid.innerHTML = tilesHtml + addTileHtml;
}

function showProfilePicker() {
    const profiles = getSavedProfiles();
    if (profiles.length === 0) {
        showLoginFormDirect();
        return;
    }
    if (!location.hash.includes('login') && location.hash !== '' && location.hash !== '#/') {
        location.hash = '#/login';
    }
    hideAllAuthSubViews();
    isManagingProfiles = false;
    const manageBtn = document.getElementById('btnToggleManageProfiles');
    if (manageBtn) manageBtn.innerText = 'Manage';
    const picker = document.getElementById('login-profiles');
    if (picker) picker.classList.remove('view-hidden');
    selectedProfileId = null;
    setInlineAuthMessage('profilePinErrorMsg', '');
    renderSavedProfilesGrid();
}

function selectProfileForPin(profileId) {
    const profile = getSavedProfiles().find(p => String(p.id) === String(profileId));
    if (!profile) {
        showProfilePicker();
        return;
    }
    selectedProfileId = profile.id;
    hideAllAuthSubViews();

    const avatarEl = document.getElementById('selectedProfileAvatar');
    const nameEl = document.getElementById('selectedProfileName');
    const handleEl = document.getElementById('selectedProfileHandle');
    const pinInput = document.getElementById('profilePinInput');

    const gradIdx = (typeof profile.grad === 'number' && profile.grad >= 0 && profile.grad <= 5)
        ? profile.grad
        : getProfileGradIndex(profile.username || profile.email || profile.id);

    if (avatarEl) {
        avatarEl.className = `profile-avatar-lg profile-grad-${gradIdx}`;
        avatarEl.innerText = getProfileInitials(profile.name);
    }
    if (nameEl) nameEl.innerText = profile.name;
    if (handleEl) handleEl.innerText = profile.username ? `@${profile.username}` : (profile.email || 'Saved Profile');
    if (pinInput) {
        pinInput.value = '';
        pinInput.type = 'password';
    }
    setInlineAuthMessage('profilePinErrorMsg', '');

    const pinView = document.getElementById('login-profile-pin');
    if (pinView) pinView.classList.remove('view-hidden');
    if (pinInput) setTimeout(() => pinInput.focus(), 60);
}

function showLoginFormDirect() {
    if (!location.hash.includes('login') && location.hash !== '' && location.hash !== '#/') {
        location.hash = '#/login';
    }
    hideAllAuthSubViews();
    const loginAuth = document.getElementById('login-auth');
    if (loginAuth) loginAuth.classList.remove('view-hidden');
    const backRow = document.getElementById('backToProfilesRow');
    if (backRow) {
        if (getSavedProfiles().length > 0) backRow.classList.remove('hidden');
        else backRow.classList.add('hidden');
    }
    setInlineAuthMessage('authErrorMsg', '');
    setInlineAuthMessage('regErrorMsg', '');
    setInlineAuthMessage('profilePinErrorMsg', '');
}

function switchProfileQuick() {
    currentUser = null;
    const appView = document.getElementById('app-view');
    if (appView) appView.classList.add('view-hidden');
    location.hash = '#/login';
    renderAuthScreen();
}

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

    if (location.hash === '#/register') {
        showRegister();
    } else if (getSavedProfiles().length > 0) {
        showProfilePicker();
    } else if (userRegistry.length === 0) {
        showRegister();
    } else {
        showLoginFormDirect();
    }
}

function showRegister() {
    if (!location.hash.includes('register')) {
        location.hash = '#/register';
    }
    hideAllAuthSubViews();
    const loginReg = document.getElementById('login-register');
    if (loginReg) loginReg.classList.remove('view-hidden');
    setInlineAuthMessage('regErrorMsg', '');
    setInlineAuthMessage('authErrorMsg', '');
    setInlineAuthMessage('profilePinErrorMsg', '');
}

function showLogin() {
    if (getSavedProfiles().length > 0) {
        showProfilePicker();
    } else {
        showLoginFormDirect();
    }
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

async function performLoginRequest(identifier, pin, { errorMsgId, pinField, submitBtn, defaultBtnText }) {
    const normalizedId = String(identifier || '').trim().toLowerCase();
    const normalizedPin = String(pin || '').trim();

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Verifying...';
    }

    const completeLocalLogin = async () => {
        const user = userRegistry.find(u => {
            const matchId = (
                String(u.email || '').toLowerCase() === normalizedId ||
                String(u.username || '').toLowerCase() === normalizedId ||
                (!u.username && String(u.name || '').toLowerCase() === normalizedId)
            );
            return matchId && u.pin && String(u.pin) === normalizedPin;
        });

        if (user) {
            currentUser = { id: user.id, name: user.name, username: user.username || '', email: user.email || '' };
            if (typeof updateDbStatus === 'function') updateDbStatus(false, 'Local Cache');
            if (pinField) pinField.value = '';
            setInlineAuthMessage(errorMsgId, '');
            await loadApp();
        } else {
            setInlineAuthMessage(errorMsgId, 'Incorrect 4-digit PIN (Local Cache).');
            triggerShake(pinField);
            if (pinField) pinField.value = '';
        }
    };

    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier: normalizedId, pin: normalizedPin })
        });

        if (isBackendUnavailableResponse(res)) {
            await completeLocalLogin();
            return;
        }

        const data = await res.json().catch(() => ({}));

        if (res.ok && data.success && data.user) {
            upsertLocalRegistryUser(data.user);
            currentUser = data.user;
            if (pinField) pinField.value = '';
            setInlineAuthMessage(errorMsgId, '');
            await loadApp();
            return;
        }

        setInlineAuthMessage(errorMsgId, data.error || 'Incorrect 4-digit PIN.');
        triggerShake(pinField);
        if (pinField) pinField.value = '';
    } catch (e) {
        await completeLocalLogin();
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerText = defaultBtnText;
        }
    }
}

async function unlockSelectedProfile() {
    const profile = getSavedProfiles().find(p => String(p.id) === String(selectedProfileId));
    if (!profile) {
        showProfilePicker();
        return;
    }
    const pinField = document.getElementById('profilePinInput');
    const submitBtn = document.getElementById('btnProfilePinSubmit');
    const pin = pinField ? pinField.value.trim() : '';

    setInlineAuthMessage('profilePinErrorMsg', '');
    if (!isValidPinFormat(pin)) {
        setInlineAuthMessage('profilePinErrorMsg', 'Enter your 4-digit PIN.');
        triggerShake(pinField);
        if (pinField) pinField.focus();
        return;
    }

    const identifier = profile.username || profile.email || profile.name;
    await performLoginRequest(identifier, pin, {
        errorMsgId: 'profilePinErrorMsg',
        pinField,
        submitBtn,
        defaultBtnText: 'Unlock'
    });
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

    await performLoginRequest(identifier, pin, {
        errorMsgId: 'authErrorMsg',
        pinField,
        submitBtn,
        defaultBtnText: 'Unlock Dashboard'
    });
}

async function loadApp() {
    // Remember this profile on the device for Hotstar-style PIN-only switching next time
    rememberProfile(currentUser);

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
