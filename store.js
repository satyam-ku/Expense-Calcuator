/* FinCaL State Store & Persistence Layer */

let currentUser = null; 
let userRegistry = [];
let expensesData = { budget: 0, list: [], lastActiveMonth: '', historyStats: {} };
let peopleData = []; 
let notesData = []; 

// Notes App Extended State
let userNoteCategories = ['Personal', 'Work', 'Study', 'Ideas'];
let notesViewMode = 'grid'; // 'grid' | 'list'
let notesSortOrder = 'date-desc'; // 'date-desc' | 'date-asc' | 'title' | 'category'
let activeNoteFilter = 'all'; // 'all' | 'favorites' | 'archive' | 'trash' | categoryName

// Universal Sorting & Filtering State across all pages
let expensesSortOrder = 'date-desc'; // 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'name-asc'
let personTxSortOrder = 'date-desc'; // 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'
let expensesMonthFilter = 'current'; // 'current' | 'all' | specific 'MMM YYYY'
let personTxMonthFilter = 'current'; // 'current' | 'all'
let notesMonthFilter = 'all'; // 'all' | 'current' | specific 'MMM YYYY'

let activePersonId = null;
let activeTxType = 'GAVE';
let currentAddMode = null;
let editingTargetMode = null; 
let editingTxId = null;
let selectedPastMonth = null;
let selectedPastYear = null;
let activeNoteViewingId = null; 
let showAllExpenses = false;
let currentTab = 'expenses';

// Pagination State (10 items per page)
const TX_PAGE_SIZE = 10;
let expensesCurrentPage = 1;
let personTxCurrentPage = 1;

function buildPaginationHTML(currentPage, totalItems, pageSize, handlerName) {
    if (totalItems <= 0) return '';
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const offset = (safePage - 1) * pageSize;
    const startItem = offset + 1;
    const endItem = Math.min(totalItems, offset + pageSize);

    if (totalPages === 1) {
        return `
            <div class="flex items-center justify-center text-[10px] font-mono uppercase tracking-widest text-gray-500">
                Showing ${startItem}–${endItem} of ${totalItems}
            </div>
        `;
    }

    // Build smart page list with ellipsis (e.g. 1 ... 4 5 6 ... 12)
    const pages = [];
    const addPage = (p) => { if (!pages.includes(p)) pages.push(p); };
    addPage(1);
    for (let p = safePage - 1; p <= safePage + 1; p++) {
        if (p > 1 && p < totalPages) addPage(p);
    }
    addPage(totalPages);
    pages.sort((a, b) => a - b);

    let pageButtonsHtml = '';
    for (let i = 0; i < pages.length; i++) {
        if (i > 0 && pages[i] - pages[i - 1] > 1) {
            pageButtonsHtml += `<span class="px-1 text-[10px] text-gray-600 font-mono select-none">…</span>`;
        }
        const p = pages[i];
        const isActive = p === safePage;
        pageButtonsHtml += `
            <button onclick="${handlerName}(${p})" ${isActive ? 'aria-current="page"' : ''} class="min-w-[30px] h-8 px-2 rounded-xl text-[11px] font-mono font-bold transition-all border ${isActive ? 'bg-amber-500 text-black border-amber-400 shadow-[0_0_12px_rgba(245,166,35,0.35)]' : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10 hover:text-white'}">
                ${p}
            </button>
        `;
    }

    const prevDisabled = safePage <= 1;
    const nextDisabled = safePage >= totalPages;

    return `
        <div class="flex flex-col sm:flex-row items-center justify-between gap-3">
            <span class="text-[10px] font-mono uppercase tracking-widest text-gray-400">
                Showing <span class="text-white font-bold">${startItem}–${endItem}</span> of <span class="text-white font-bold">${totalItems}</span>
                <span class="text-gray-600 ml-1">• Page ${safePage}/${totalPages}</span>
            </span>
            <div class="flex items-center gap-1.5">
                <button onclick="${handlerName}(${safePage - 1})" ${prevDisabled ? 'disabled' : ''} class="h-8 px-3 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider border transition-all flex items-center gap-1 ${prevDisabled ? 'bg-white/[0.02] text-gray-600 border-white/5 cursor-not-allowed' : 'bg-white/5 text-amber-300 border-white/10 hover:bg-white/10 hover:border-amber-400/30'}">
                    <i class="fa-solid fa-chevron-left text-[9px]"></i> Prev
                </button>
                <div class="flex items-center gap-1">${pageButtonsHtml}</div>
                <button onclick="${handlerName}(${safePage + 1})" ${nextDisabled ? 'disabled' : ''} class="h-8 px-3 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider border transition-all flex items-center gap-1 ${nextDisabled ? 'bg-white/[0.02] text-gray-600 border-white/5 cursor-not-allowed' : 'bg-white/5 text-amber-300 border-white/10 hover:bg-white/10 hover:border-amber-400/30'}">
                    Next <i class="fa-solid fa-chevron-right text-[9px]"></i>
                </button>
            </div>
        </div>
    `;
}

// --- Shared Date & Month-Year Engine ---
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatCurrentDateTime(d = new Date()) {
    const day = d.getDate();
    const month = MONTH_NAMES[d.getMonth()];
    const year = d.getFullYear();
    const timeStr = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    return `${day} ${month} ${year}, ${timeStr}`;
}

function formatCurrentMonthYear(d = new Date()) {
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

// Robustly extracts { day, month, monthIdx, year, monthYearKey }
// Fully backwards-compatible with legacy "DD MMM, hh:mm A" and new "DD MMM YYYY, hh:mm A"
function extractDateParts(dateStr, fallbackTimestamp = null) {
    if (!dateStr || typeof dateStr !== 'string') {
        const fallback = fallbackTimestamp ? new Date(fallbackTimestamp) : new Date();
        const m = MONTH_NAMES[fallback.getMonth()];
        const y = fallback.getFullYear();
        return { day: fallback.getDate(), month: m, monthIdx: fallback.getMonth(), year: y, monthYearKey: `${m} ${y}` };
    }

    const cleanStr = dateStr.replace(/,/g, ' ');
    const parts = cleanStr.trim().split(/\s+/);
    
    let monthIdx = -1;
    let monthName = '';
    let day = 1;
    let year = null;

    for (let part of parts) {
        const cleanPart = part.replace(/[^a-zA-Z0-9]/g, '');
        if (/^(19\d\d|20\d\d|2100)$/.test(cleanPart)) {
            year = parseInt(cleanPart);
            continue;
        }
        const idx = MONTH_NAMES.findIndex(m => m.toLowerCase() === cleanPart.toLowerCase().slice(0, 3));
        if (idx !== -1 && monthIdx === -1) {
            monthIdx = idx;
            monthName = MONTH_NAMES[idx];
            continue;
        }
        if (/^\d{1,2}$/.test(cleanPart) && day === 1 && !year) {
            day = parseInt(cleanPart);
        }
    }

    if (monthIdx === -1 && parts.length > 0) {
        const idx0 = MONTH_NAMES.findIndex(m => m.toLowerCase() === parts[0].toLowerCase().slice(0, 3));
        if (idx0 !== -1) { monthIdx = idx0; monthName = MONTH_NAMES[idx0]; }
        else if (parts.length > 1) {
            const idx1 = MONTH_NAMES.findIndex(m => m.toLowerCase() === parts[1].toLowerCase().slice(0, 3));
            if (idx1 !== -1) { monthIdx = idx1; monthName = MONTH_NAMES[idx1]; }
        }
    }

    if (!year) {
        if (fallbackTimestamp && !isNaN(fallbackTimestamp) && fallbackTimestamp > 1000000000000) {
            year = new Date(fallbackTimestamp).getFullYear();
        } else {
            year = new Date().getFullYear();
        }
    }

    if (monthIdx === -1) {
        monthIdx = new Date().getMonth();
        monthName = MONTH_NAMES[monthIdx];
    }

    return {
        day,
        month: monthName,
        monthIdx,
        year,
        monthYearKey: `${monthName} ${year}`
    };
}

function parseMonthYearKey(key) {
    if (!key) return { month: 'Jan', monthIdx: 0, year: new Date().getFullYear() };
    const parts = String(key).trim().split(/\s+/);
    let monthIdx = 0;
    let year = new Date().getFullYear();
    if (parts.length >= 2) {
        const mIdx = MONTH_NAMES.indexOf(parts[0]);
        if (mIdx !== -1) monthIdx = mIdx;
        const y = parseInt(parts[1]);
        if (!isNaN(y)) year = y;
    } else if (parts.length === 1) {
        const mIdx = MONTH_NAMES.indexOf(parts[0]);
        if (mIdx !== -1) monthIdx = mIdx;
    }
    return { month: MONTH_NAMES[monthIdx], monthIdx, year };
}

function compareMonthYearDesc(keyA, keyB) {
    const pA = parseMonthYearKey(keyA);
    const pB = parseMonthYearKey(keyB);
    if (pA.year !== pB.year) return pB.year - pA.year;
    return pB.monthIdx - pA.monthIdx;
}

function isItemInMonthYear(item, targetMonthYearKey) {
    const itemParts = extractDateParts(item.date, item.id);
    const target = parseMonthYearKey(targetMonthYearKey);
    return itemParts.monthIdx === target.monthIdx && itemParts.year === target.year;
}

function formatMoney(amount) { 
    return parseFloat(amount).toFixed(2); 
}

function customConfirm(title, message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirm-modal');
        const titleEl = document.getElementById('confirm-title');
        const messageEl = document.getElementById('confirm-message');
        const yesBtn = document.getElementById('confirm-yes');
        const noBtn = document.getElementById('confirm-cancel');

        if (!modal || !titleEl || !messageEl || !yesBtn || !noBtn) {
            resolve(confirm(`${title}: ${message}`));
            return;
        }

        titleEl.innerText = title;
        messageEl.innerText = message;
        modal.classList.remove('hidden');

        const cleanup = (val) => {
            modal.classList.add('hidden');
            yesBtn.onclick = null;
            noBtn.onclick = null;
            resolve(val);
        };

        yesBtn.onclick = () => cleanup(true);
        noBtn.onclick = () => cleanup(false);
    });
}

// --- MongoDB Backend API Configuration ---
const API_BASE = (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) 
    ? '' 
    : 'http://localhost:5000';

let isDbConnected = false;

function updateDbStatus(connected, text = null) {
    isDbConnected = connected;
    const badges = [
        document.getElementById('dbConnectionBadge'),
        document.getElementById('dbConnectionBadgeLogin'),
        document.getElementById('dbConnectionBadgeProfiles')
    ].filter(Boolean);

    badges.forEach(badge => {
        if (connected) {
            badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]';
            badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> ${text || 'MongoDB'}`;
        } else {
            badge.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-950/80 border border-amber-500/30 text-amber-400';
            badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> ${text || 'Offline'}`;
        }
    });
}

async function initSystem() {
    // 1. Read local registry as immediate fallback
    const registry = localStorage.getItem('neonFlux_registry');
    if (registry) userRegistry = JSON.parse(registry);

    // 2. Fetch from MongoDB backend
    try {
        const res = await fetch(`${API_BASE}/api/users`);
        const isJson = (res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : '').toLowerCase().includes('application/json');
        if (res.ok && isJson) {
            const data = await res.json();
            if (data.success && Array.isArray(data.users)) {
                data.users.forEach(u => {
                    const idx = userRegistry.findIndex(x => x.id === u.id);
                    const safe = { id: u.id, name: u.name, username: u.username || '', email: u.email || '' };
                    if (idx === -1) userRegistry.push(safe);
                    else userRegistry[idx] = { ...userRegistry[idx], ...safe };
                });
                localStorage.setItem('neonFlux_registry', JSON.stringify(userRegistry));
                updateDbStatus(true, 'MongoDB');

                // Refresh auth screen view if user is not logged in and not currently on register
                if (!currentUser && userRegistry.length > 0 && location.hash !== '#/register') {
                    if (typeof getSavedProfiles === 'function' && getSavedProfiles().length > 0) {
                        if (typeof showProfilePicker === 'function') showProfilePicker();
                    } else if (typeof showLogin === 'function') {
                        showLogin();
                    }
                }
            }
        } else {
            updateDbStatus(false, 'Local Cache');
        }
    } catch (e) {
        console.warn("Backend not reached, running on local cache:", e);
        updateDbStatus(false, 'Local Cache');
    }
}

let saveDebounceTimer = null;

function syncDataWithBackend() {
    if (!currentUser) return;
    clearTimeout(saveDebounceTimer);
    saveDebounceTimer = setTimeout(async () => {
        try {
            const payload = {
                expensesData,
                peopleData,
                notesData,
                userNoteCategories,
                settings: {
                    notesViewMode,
                    notesSortOrder,
                    activeNoteFilter,
                    expensesSortOrder,
                    personTxSortOrder,
                    expensesMonthFilter,
                    personTxMonthFilter,
                    notesMonthFilter
                }
            };
            const res = await fetch(`${API_BASE}/api/data/${currentUser.id}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const isJson = (res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : '').toLowerCase().includes('application/json');
            if (res.ok && isJson) {
                updateDbStatus(true, 'MongoDB Synced');
                setTimeout(() => updateDbStatus(true, 'MongoDB'), 2000);
            } else {
                updateDbStatus(false, 'Local Cache');
            }
        } catch (e) {
            console.warn("MongoDB sync failed, data preserved in localStorage:", e);
            updateDbStatus(false, 'Local Cache');
        }
    }, 400);
}

function saveAll() {
    if (!currentUser) return;
    // Immediate localStorage save for instantaneous response
    localStorage.setItem('neonFlux_expenses_' + currentUser.id, JSON.stringify(expensesData));
    localStorage.setItem('neonFlux_people_' + currentUser.id, JSON.stringify(peopleData));
    localStorage.setItem('neonFlux_notes_' + currentUser.id, JSON.stringify(notesData));
    localStorage.setItem('neonFlux_noteCats_' + currentUser.id, JSON.stringify(userNoteCategories));
    localStorage.setItem('neonFlux_noteViewMode_' + currentUser.id, notesViewMode);
    localStorage.setItem('neonFlux_noteSort_' + currentUser.id, notesSortOrder);
    localStorage.setItem('neonFlux_expensesSort_' + currentUser.id, expensesSortOrder);
    localStorage.setItem('neonFlux_personTxSort_' + currentUser.id, personTxSortOrder);
    localStorage.setItem('neonFlux_notesMonthFilter_' + currentUser.id, notesMonthFilter);

    // Asynchronous backend MongoDB persistence
    syncDataWithBackend();
}

async function loadData() {
    if (!currentUser) return;
    expensesData = { budget: 0, list: [], lastActiveMonth: '', historyStats: {} }; 
    peopleData = []; 
    notesData = [];
    userNoteCategories = ['Personal', 'Work', 'Study', 'Ideas'];
    notesViewMode = 'grid';
    notesSortOrder = 'date-desc';
    activeNoteFilter = 'all';
    expensesSortOrder = 'date-desc';
    personTxSortOrder = 'date-desc';
    notesMonthFilter = 'all';
    
    // 1. First load from localStorage for instant display
    const e = localStorage.getItem('neonFlux_expenses_' + currentUser.id); 
    if (e) expensesData = { ...expensesData, ...JSON.parse(e) };
    
    const p = localStorage.getItem('neonFlux_people_' + currentUser.id); 
    if (p) peopleData = JSON.parse(p);
    
    const n = localStorage.getItem('neonFlux_notes_' + currentUser.id); 
    if (n) notesData = JSON.parse(n);
    
    const cats = localStorage.getItem('neonFlux_noteCats_' + currentUser.id);
    if (cats) userNoteCategories = JSON.parse(cats);

    const nMonth = localStorage.getItem('neonFlux_notesMonthFilter_' + currentUser.id);
    if (nMonth) notesMonthFilter = nMonth;

    // 2. Fetch authoritative state from MongoDB backend
    try {
        const res = await fetch(`${API_BASE}/api/data/${currentUser.id}`);
        const isJson = (res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : '').toLowerCase().includes('application/json');
        if (res.ok && isJson) {
            const data = await res.json();
            if (data.success && !data.isNewUser) {
                if (data.expensesData) expensesData = data.expensesData;
                if (Array.isArray(data.peopleData)) peopleData = data.peopleData;
                if (Array.isArray(data.notesData)) notesData = data.notesData;
                if (Array.isArray(data.userNoteCategories)) userNoteCategories = data.userNoteCategories;
                if (data.settings) {
                    if (data.settings.notesViewMode) notesViewMode = data.settings.notesViewMode;
                    if (data.settings.notesSortOrder) notesSortOrder = data.settings.notesSortOrder;
                    if (data.settings.expensesSortOrder) expensesSortOrder = data.settings.expensesSortOrder;
                    if (data.settings.personTxSortOrder) personTxSortOrder = data.settings.personTxSortOrder;
                    if (data.settings.notesMonthFilter) notesMonthFilter = data.settings.notesMonthFilter;
                }
                updateDbStatus(true, 'MongoDB');
            } else if (data.isNewUser && (expensesData.list.length > 0 || peopleData.length > 0)) {
                // New user in MongoDB but has local data: push to MongoDB!
                syncDataWithBackend();
            }
        }
    } catch (err) {
        console.warn("Failed to load from MongoDB, using local cache:", err);
        updateDbStatus(false, 'Local Cache');
    }
    
    if (!peopleData.some(x => x.id === 'myself')) { 
        peopleData.push({ id: 'myself', name: 'Myself', transactions: [], interestMode: 'none', isGroup: false }); 
        saveAll(); 
    }
    
    // Migrate legacy bare month keys in historyStats (e.g., 'Jul' -> 'Jul 2026')
    if (expensesData.historyStats) {
        const currentYear = new Date().getFullYear();
        const migratedStats = {};
        Object.keys(expensesData.historyStats).forEach(key => {
            if (!key.includes(' ') && MONTH_NAMES.includes(key)) {
                migratedStats[`${key} ${currentYear}`] = expensesData.historyStats[key];
            } else {
                migratedStats[key] = expensesData.historyStats[key];
            }
        });
        expensesData.historyStats = migratedStats;
    }

    const currentMonthYear = formatCurrentMonthYear();
    // Normalize lastActiveMonth if legacy bare month
    if (expensesData.lastActiveMonth && !expensesData.lastActiveMonth.includes(' ') && MONTH_NAMES.includes(expensesData.lastActiveMonth)) {
        expensesData.lastActiveMonth = `${expensesData.lastActiveMonth} ${new Date().getFullYear()}`;
    }

    if (expensesData.lastActiveMonth && expensesData.lastActiveMonth !== currentMonthYear) {
        const prevMonthKey = expensesData.lastActiveMonth; 
        const prevSpent = expensesData.list.filter(item => isItemInMonthYear(item, prevMonthKey)).reduce((sum, i) => sum + i.amount, 0);
        if (!expensesData.historyStats) expensesData.historyStats = {};
        expensesData.historyStats[prevMonthKey] = { limit: expensesData.budget, spent: prevSpent };
        expensesData.budget = 0;
    }
    expensesData.lastActiveMonth = currentMonthYear; 
    saveAll();
}

async function resetSystem() { 
    if (await customConfirm("Total Reset", "DANGER: Delete ALL users and data?")) { 
        try {
            await fetch(`${API_BASE}/api/reset`, { method: 'POST' });
        } catch (e) {
            console.warn("Failed to reset backend database:", e);
        }
        localStorage.clear(); 
        window.location.hash = '';
        window.location.reload(); 
    } 
}

// ==========================================================================
// Full Account Data Backup: Export & Import (Expenses, Ledgers, Notes, Settings)
// ==========================================================================

let pendingBackupImport = null;

function escapeBackupHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function buildCurrentBackupPayload() {
    return {
        app: 'FinCaL',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        user: currentUser ? { id: currentUser.id, name: currentUser.name } : null,
        expensesData: {
            budget: Number(expensesData.budget) || 0,
            list: Array.isArray(expensesData.list) ? expensesData.list : [],
            lastActiveMonth: expensesData.lastActiveMonth || formatCurrentMonthYear(),
            historyStats: (expensesData.historyStats && typeof expensesData.historyStats === 'object') ? expensesData.historyStats : {}
        },
        peopleData: Array.isArray(peopleData) ? peopleData : [],
        notesData: Array.isArray(notesData) ? notesData : [],
        userNoteCategories: Array.isArray(userNoteCategories) && userNoteCategories.length > 0
            ? userNoteCategories
            : ['Personal', 'Work', 'Study', 'Ideas'],
        settings: {
            notesViewMode,
            notesSortOrder,
            activeNoteFilter,
            expensesSortOrder,
            personTxSortOrder,
            expensesMonthFilter,
            personTxMonthFilter,
            notesMonthFilter
        }
    };
}

function setBackupStatus(message, type = 'info') {
    const el = document.getElementById('backupStatusMessage');
    if (!el) return;
    const styles = {
        success: 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300',
        error: 'bg-red-950/70 border-red-500/40 text-red-300',
        info: 'bg-amber-950/70 border-amber-500/30 text-amber-200'
    };
    el.className = `rounded-2xl p-3 text-xs font-mono border ${styles[type] || styles.info}`;
    el.innerText = message;
    el.classList.remove('hidden');
}

function clearBackupStatus() {
    const el = document.getElementById('backupStatusMessage');
    if (!el) return;
    el.classList.add('hidden');
    el.innerText = '';
}

function renderBackupCurrentSummary() {
    const container = document.getElementById('backupCurrentSummary');
    if (!container) return;
    const expCount = Array.isArray(expensesData.list) ? expensesData.list.length : 0;
    const ledgerCount = Array.isArray(peopleData) ? peopleData.length : 0;
    const noteCount = Array.isArray(notesData) ? notesData.length : 0;
    const budgetVal = Number(expensesData.budget) || 0;

    container.innerHTML = `
        <div class="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
            <p class="text-[9px] text-gray-400 font-mono uppercase">Expenses</p>
            <p class="text-sm font-mono font-bold text-amber-300 mt-0.5">${expCount}</p>
        </div>
        <div class="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
            <p class="text-[9px] text-gray-400 font-mono uppercase">Ledgers</p>
            <p class="text-sm font-mono font-bold text-sky-300 mt-0.5">${ledgerCount}</p>
        </div>
        <div class="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
            <p class="text-[9px] text-gray-400 font-mono uppercase">Notes</p>
            <p class="text-sm font-mono font-bold text-emerald-300 mt-0.5">${noteCount}</p>
        </div>
        <div class="bg-white/5 border border-white/10 rounded-xl p-2.5 text-center">
            <p class="text-[9px] text-gray-400 font-mono uppercase">Budget</p>
            <p class="text-xs font-mono font-bold text-white mt-1 truncate">₹${formatMoney(budgetVal)}</p>
        </div>
    `;
}

function openBackupModal() {
    if (!currentUser) return;
    pendingBackupImport = null;
    clearBackupStatus();
    const preview = document.getElementById('backupImportPreview');
    if (preview) {
        preview.classList.add('hidden');
        preview.innerHTML = '';
    }
    const fileInput = document.getElementById('backupFileInput');
    if (fileInput) fileInput.value = '';

    renderBackupCurrentSummary();
    const modal = document.getElementById('backupModal');
    if (modal) modal.classList.remove('hidden');
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

function closeBackupModal() {
    const modal = document.getElementById('backupModal');
    if (modal) modal.classList.add('hidden');
    pendingBackupImport = null;
}

function triggerBackupFileInput() {
    const input = document.getElementById('backupFileInput');
    if (input) {
        input.value = '';
        input.click();
    }
}

function exportFullBackup() {
    if (!currentUser) return setBackupStatus('Please login first to export data.', 'error');
    try {
        const payload = buildCurrentBackupPayload();
        const jsonStr = JSON.stringify(payload, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const safeName = (currentUser.name || 'user').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'user';
        const dateStamp = new Date().toISOString().slice(0, 10);
        const filename = `fincal_backup_${safeName}_${dateStamp}.json`;

        const a = document.createElement('a');
        a.setAttribute('href', url);
        a.setAttribute('download', filename);
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);

        const totalTx = payload.peopleData.reduce((sum, p) => sum + (Array.isArray(p.transactions) ? p.transactions.length : 0), 0);
        setBackupStatus(
            `Exported "${filename}" (${payload.expensesData.list.length} expenses, ${payload.peopleData.length} ledgers / ${totalTx} txns, ${payload.notesData.length} notes).`,
            'success'
        );
    } catch (err) {
        console.error('Export failed:', err);
        setBackupStatus('Export failed. Please try again.', 'error');
    }
}

function validateBackupPayload(raw) {
    if (Array.isArray(raw)) {
        return { valid: false, error: 'This looks like a Notes-only export. Please select a full FinCaL backup JSON file.' };
    }
    if (!raw || typeof raw !== 'object') {
        return { valid: false, error: 'Invalid backup file format (expected a JSON object).' };
    }
    const hasCoreSection = (
        (raw.expensesData && typeof raw.expensesData === 'object') ||
        Array.isArray(raw.peopleData) ||
        Array.isArray(raw.notesData)
    );
    if (!hasCoreSection) {
        return { valid: false, error: 'File does not contain FinCaL expenses, ledgers, or notes data.' };
    }

    const exp = (raw.expensesData && typeof raw.expensesData === 'object') ? raw.expensesData : {};
    const normalized = {
        app: raw.app || 'FinCaL',
        exportedAt: raw.exportedAt || null,
        user: raw.user && typeof raw.user === 'object' ? { id: raw.user.id || '', name: raw.user.name || '' } : null,
        expensesData: {
            budget: isNaN(parseFloat(exp.budget)) ? 0 : parseFloat(exp.budget),
            list: Array.isArray(exp.list) ? exp.list.filter(item => item && typeof item === 'object').map(item => ({
                ...item,
                amount: parseFloat(item.amount) || 0
            })) : [],
            lastActiveMonth: exp.lastActiveMonth || formatCurrentMonthYear(),
            historyStats: (exp.historyStats && typeof exp.historyStats === 'object') ? { ...exp.historyStats } : {}
        },
        peopleData: Array.isArray(raw.peopleData) ? raw.peopleData.filter(p => p && typeof p === 'object').map(p => ({
            ...p,
            transactions: Array.isArray(p.transactions) ? p.transactions.filter(t => t && typeof t === 'object').map(t => ({
                ...t,
                amount: parseFloat(t.amount) || 0
            })) : [],
            members: Array.isArray(p.members) ? [...p.members] : []
        })) : [],
        notesData: Array.isArray(raw.notesData) ? raw.notesData.filter(n => n && typeof n === 'object').map(n => ({
            ...n,
            category: n.category || 'Personal',
            isPinned: Boolean(n.isPinned),
            isFavorite: Boolean(n.isFavorite),
            isArchived: Boolean(n.isArchived),
            isTrashed: Boolean(n.isTrashed),
            colorCode: n.colorCode || 'neonBlue'
        })) : [],
        userNoteCategories: Array.isArray(raw.userNoteCategories) && raw.userNoteCategories.length > 0
            ? raw.userNoteCategories.filter(c => typeof c === 'string' && c.trim().length > 0).map(c => c.trim())
            : ['Personal', 'Work', 'Study', 'Ideas'],
        settings: (raw.settings && typeof raw.settings === 'object') ? { ...raw.settings } : {}
    };

    // Normalize legacy bare month keys in historyStats (e.g. 'Jul' -> 'Jul 2026')
    const currentYear = new Date().getFullYear();
    const migratedStats = {};
    Object.keys(normalized.expensesData.historyStats).forEach(key => {
        if (!key.includes(' ') && MONTH_NAMES.includes(key)) {
            migratedStats[`${key} ${currentYear}`] = normalized.expensesData.historyStats[key];
        } else {
            migratedStats[key] = normalized.expensesData.historyStats[key];
        }
    });
    normalized.expensesData.historyStats = migratedStats;

    return { valid: true, payload: normalized };
}

function handleBackupFileSelect(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    const preview = document.getElementById('backupImportPreview');
    pendingBackupImport = null;
    if (preview) {
        preview.classList.add('hidden');
        preview.innerHTML = '';
    }
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        let parsed;
        try {
            parsed = JSON.parse(e.target.result);
        } catch (err) {
            setBackupStatus('Invalid JSON file. Could not parse backup contents.', 'error');
            return;
        }

        const check = validateBackupPayload(parsed);
        if (!check.valid) {
            setBackupStatus(check.error, 'error');
            return;
        }

        pendingBackupImport = check.payload;
        clearBackupStatus();

        const p = check.payload;
        const ledgerTxCount = p.peopleData.reduce((sum, person) => sum + person.transactions.length, 0);
        const historyCount = Object.keys(p.expensesData.historyStats).length;
        const exportedDateLabel = p.exportedAt
            ? new Date(p.exportedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
            : 'Unknown date';
        const sourceUserLabel = p.user && p.user.name ? escapeBackupHtml(p.user.name) : 'FinCaL Account';

        if (preview) {
            preview.innerHTML = `
                <div class="bg-black/35 border border-sky-400/25 rounded-2xl p-3.5 space-y-2.5">
                    <div class="flex items-center justify-between gap-2 text-[10px] font-mono">
                        <span class="text-sky-300 font-bold uppercase truncate">From: ${sourceUserLabel}</span>
                        <span class="text-gray-500 shrink-0">${escapeBackupHtml(exportedDateLabel)}</span>
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center">
                        <div class="bg-white/5 rounded-xl p-2">
                            <p class="text-[9px] text-gray-400 font-mono uppercase">Expenses</p>
                            <p class="text-xs font-mono font-bold text-amber-300">${p.expensesData.list.length}</p>
                            <p class="text-[8px] text-gray-500 font-mono">${historyCount} hist mo.</p>
                        </div>
                        <div class="bg-white/5 rounded-xl p-2">
                            <p class="text-[9px] text-gray-400 font-mono uppercase">Ledgers</p>
                            <p class="text-xs font-mono font-bold text-sky-300">${p.peopleData.length}</p>
                            <p class="text-[8px] text-gray-500 font-mono">${ledgerTxCount} txns</p>
                        </div>
                        <div class="bg-white/5 rounded-xl p-2">
                            <p class="text-[9px] text-gray-400 font-mono uppercase">Notes</p>
                            <p class="text-xs font-mono font-bold text-emerald-300">${p.notesData.length}</p>
                            <p class="text-[8px] text-gray-500 font-mono">${p.userNoteCategories.length} cats</p>
                        </div>
                    </div>
                    <p class="text-[10px] text-gray-400 font-mono text-center">Budget: <span class="text-white font-bold">₹${formatMoney(p.expensesData.budget)}</span> • File: <span class="text-gray-300">${escapeBackupHtml(file.name)}</span></p>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                    <button onclick="applyBackupImport('merge')" class="py-3 rounded-2xl bg-white/5 border border-sky-400/35 text-sky-300 font-bold text-xs uppercase tracking-wider hover:bg-sky-500/15 transition">Merge Data</button>
                    <button onclick="applyBackupImport('replace')" class="py-3 rounded-2xl bg-emerald-500 text-black font-bold text-xs uppercase tracking-wider shadow-[0_0_18px_rgba(16,185,129,0.3)] hover:bg-emerald-400 transition">Replace All</button>
                </div>
            `;
            preview.classList.remove('hidden');
        }
    };
    reader.onerror = () => {
        setBackupStatus('Failed to read the selected file.', 'error');
    };
    reader.readAsText(file);
}

function mergeBackupIntoState(incoming) {
    // 1. Merge expenses
    const existingExpIds = new Set(expensesData.list.map(item => String(item.id)));
    incoming.expensesData.list.forEach(item => {
        if (!existingExpIds.has(String(item.id))) {
            expensesData.list.push(item);
            existingExpIds.add(String(item.id));
        }
    });
    if ((Number(expensesData.budget) || 0) === 0 && incoming.expensesData.budget > 0) {
        expensesData.budget = incoming.expensesData.budget;
    }
    if (!expensesData.historyStats) expensesData.historyStats = {};
    Object.keys(incoming.expensesData.historyStats).forEach(mKey => {
        const incStat = incoming.expensesData.historyStats[mKey];
        if (!expensesData.historyStats[mKey]) {
            expensesData.historyStats[mKey] = { limit: Number(incStat.limit) || 0, spent: Number(incStat.spent) || 0 };
        } else if ((Number(expensesData.historyStats[mKey].limit) || 0) === 0 && (Number(incStat.limit) || 0) > 0) {
            expensesData.historyStats[mKey].limit = Number(incStat.limit) || 0;
        }
    });
    Object.keys(expensesData.historyStats).forEach(mKey => {
        const mSpent = expensesData.list.filter(item => isItemInMonthYear(item, mKey)).reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
        expensesData.historyStats[mKey].spent = mSpent;
    });

    // 2. Merge people ledgers & transactions
    incoming.peopleData.forEach(incPerson => {
        const existingPerson = peopleData.find(p => String(p.id) === String(incPerson.id));
        if (!existingPerson) {
            peopleData.push(incPerson);
        } else {
            if (!Array.isArray(existingPerson.transactions)) existingPerson.transactions = [];
            const txIds = new Set(existingPerson.transactions.map(t => String(t.id)));
            incPerson.transactions.forEach(tx => {
                if (!txIds.has(String(tx.id))) {
                    existingPerson.transactions.push(tx);
                    txIds.add(String(tx.id));
                }
            });
            if (existingPerson.isGroup && Array.isArray(incPerson.members)) {
                const memberSet = new Set(existingPerson.members.map(String));
                incPerson.members.forEach(mId => {
                    if (!memberSet.has(String(mId))) {
                        existingPerson.members.push(mId);
                        memberSet.add(String(mId));
                    }
                });
            }
        }
    });

    // 3. Merge notes
    const noteIds = new Set(notesData.map(n => String(n.id)));
    incoming.notesData.forEach(n => {
        if (!noteIds.has(String(n.id))) {
            notesData.push(n);
            noteIds.add(String(n.id));
        }
    });

    // 4. Merge note categories
    const catSet = new Set(userNoteCategories);
    incoming.userNoteCategories.forEach(c => {
        if (!catSet.has(c)) {
            userNoteCategories.push(c);
            catSet.add(c);
        }
    });
}

function replaceStateWithBackup(incoming) {
    expensesData = {
        budget: incoming.expensesData.budget,
        list: [...incoming.expensesData.list],
        lastActiveMonth: incoming.expensesData.lastActiveMonth || formatCurrentMonthYear(),
        historyStats: { ...incoming.expensesData.historyStats }
    };
    peopleData = incoming.peopleData.map(p => ({ ...p, transactions: [...p.transactions], members: [...p.members] }));
    notesData = incoming.notesData.map(n => ({ ...n }));
    userNoteCategories = [...incoming.userNoteCategories];

    const s = incoming.settings || {};
    if (s.notesViewMode) notesViewMode = s.notesViewMode;
    if (s.notesSortOrder) notesSortOrder = s.notesSortOrder;
    if (s.activeNoteFilter) activeNoteFilter = s.activeNoteFilter;
    if (s.expensesSortOrder) expensesSortOrder = s.expensesSortOrder;
    if (s.personTxSortOrder) personTxSortOrder = s.personTxSortOrder;
    if (s.expensesMonthFilter) expensesMonthFilter = s.expensesMonthFilter;
    if (s.personTxMonthFilter) personTxMonthFilter = s.personTxMonthFilter;
    if (s.notesMonthFilter) notesMonthFilter = s.notesMonthFilter;
}

async function syncDataWithBackendImmediate() {
    if (!currentUser) return false;
    clearTimeout(saveDebounceTimer);
    try {
        const payload = {
            expensesData,
            peopleData,
            notesData,
            userNoteCategories,
            settings: {
                notesViewMode,
                notesSortOrder,
                activeNoteFilter,
                expensesSortOrder,
                personTxSortOrder,
                expensesMonthFilter,
                personTxMonthFilter,
                notesMonthFilter
            }
        };
        const res = await fetch(`${API_BASE}/api/data/${currentUser.id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const isJson = (res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : '').toLowerCase().includes('application/json');
        if (res.ok && isJson) {
            updateDbStatus(true, 'MongoDB Synced');
            setTimeout(() => updateDbStatus(true, 'MongoDB'), 2000);
            return true;
        }
        updateDbStatus(false, 'Local Cache');
    } catch (e) {
        console.warn('Immediate MongoDB sync failed, saved in localStorage:', e);
        updateDbStatus(false, 'Local Cache');
    }
    return false;
}

async function applyBackupImport(mode) {
    if (!currentUser || !pendingBackupImport) return;
    const isReplace = mode === 'replace';
    const confirmTitle = isReplace ? 'Replace All Data?' : 'Merge Backup Data?';
    const confirmMsg = isReplace
        ? 'Your current expenses, ledgers, notes, and settings will be replaced with this backup.'
        : 'New expenses, ledger transactions, notes, and categories from this backup will be added without deleting existing data.';

    if (!(await customConfirm(confirmTitle, confirmMsg))) return;

    if (isReplace) {
        replaceStateWithBackup(pendingBackupImport);
    } else {
        mergeBackupIntoState(pendingBackupImport);
    }

    // Ensure 'myself' ledger invariant always holds
    if (!peopleData.some(x => x.id === 'myself')) {
        peopleData.push({ id: 'myself', name: 'Myself', transactions: [], interestMode: 'none', isGroup: false });
    }

    expensesCurrentPage = 1;
    personTxCurrentPage = 1;

    // Persist immediately to localStorage + MongoDB
    localStorage.setItem('neonFlux_expenses_' + currentUser.id, JSON.stringify(expensesData));
    localStorage.setItem('neonFlux_people_' + currentUser.id, JSON.stringify(peopleData));
    localStorage.setItem('neonFlux_notes_' + currentUser.id, JSON.stringify(notesData));
    localStorage.setItem('neonFlux_noteCats_' + currentUser.id, JSON.stringify(userNoteCategories));
    localStorage.setItem('neonFlux_noteViewMode_' + currentUser.id, notesViewMode);
    localStorage.setItem('neonFlux_noteSort_' + currentUser.id, notesSortOrder);
    localStorage.setItem('neonFlux_expensesSort_' + currentUser.id, expensesSortOrder);
    localStorage.setItem('neonFlux_personTxSort_' + currentUser.id, personTxSortOrder);
    localStorage.setItem('neonFlux_notesMonthFilter_' + currentUser.id, notesMonthFilter);

    const synced = await syncDataWithBackendImmediate();

    // Refresh active UI cleanly
    const personOverlay = document.getElementById('personDetailOverlay');
    if (personOverlay && personOverlay.classList.contains('open')) {
        personOverlay.classList.replace('open', 'closed');
        activePersonId = null;
    }
    const noteOverlay = document.getElementById('noteInlineViewerOverlay');
    if (noteOverlay && !noteOverlay.classList.contains('hidden')) {
        noteOverlay.classList.add('hidden');
        activeNoteViewingId = null;
    }
    if (typeof renderExpenses === 'function') renderExpenses();
    if (typeof renderPeopleGrid === 'function') renderPeopleGrid();
    if (typeof renderNotes === 'function') renderNotes();

    pendingBackupImport = null;
    const preview = document.getElementById('backupImportPreview');
    if (preview) {
        preview.classList.add('hidden');
        preview.innerHTML = '';
    }
    const fileInput = document.getElementById('backupFileInput');
    if (fileInput) fileInput.value = '';

    renderBackupCurrentSummary();
    setBackupStatus(
        `${isReplace ? 'Full restore' : 'Merge'} complete! (${expensesData.list.length} expenses, ${peopleData.length} ledgers, ${notesData.length} notes)${synced ? ' • Synced to MongoDB.' : ' • Saved locally (MongoDB offline).'}`,
        'success'
    );
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('backupModal');
        if (modal && !modal.classList.contains('hidden')) {
            closeBackupModal();
        }
    }
});
