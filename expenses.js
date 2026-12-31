/* FinCaL Personal Expenses & Budget Controller */

let currentAnalyticsTab = 'category'; // 'category' | 'history'
let categoryAnalyticsMonth = 'current'; // 'current' | 'all' | specific 'MMM YYYY'

// Helper function to parse transaction date string into timestamp
function parseTxDate(dateStr) {
    if (!dateStr) return 0;
    const parts = extractDateParts(dateStr);
    const cleanStr = String(dateStr).replace(/,/g, ' ');
    const tokens = cleanStr.trim().split(/\s+/);
    let hours = 12, minutes = 0;
    for (let i = 0; i < tokens.length; i++) {
        if (tokens[i].includes(':')) {
            const timeParts = tokens[i].split(':');
            hours = parseInt(timeParts[0]) || 12;
            minutes = parseInt(timeParts[1]) || 0;
        }
        if (tokens[i].toUpperCase() === 'PM' && hours < 12) hours += 12;
        if (tokens[i].toUpperCase() === 'AM' && hours === 12) hours = 0;
    }
    return new Date(parts.year, parts.monthIdx, parts.day, hours, minutes).getTime();
}

// 1. Comprehensive 13-Category Classification Engine
function getCategoryForExpense(name) {
    const n = name.toLowerCase();
    
    // Food & Dining
    if (n.includes('food') || n.includes('lunch') || n.includes('dinner') || n.includes('breakfast') || 
        n.includes('restaurant') || n.includes('snack') || n.includes('coffee') || n.includes('cafe') || 
        n.includes('tea') || n.includes('chai') || n.includes('starbucks') || n.includes('zomato') || 
        n.includes('swiggy') || n.includes('bakery') || n.includes('pizza') || n.includes('burger')) {
        return { id: 'food', name: 'Food & Dining', icon: 'fa-utensils', color: '#f5a623' };
    }
    
    // Groceries & Supplies
    if (n.includes('grocery') || n.includes('supermarket') || n.includes('mart') || n.includes('fruit') || 
        n.includes('veg') || n.includes('vegetable') || n.includes('milk') || n.includes('dairy') || 
        n.includes('zepto') || n.includes('blinkit') || n.includes('instamart')) {
        return { id: 'grocery', name: 'Groceries', icon: 'fa-shopping-basket', color: '#7ec87e' };
    }
    
    // Transport & Fuel
    if (n.includes('fuel') || n.includes('gas') || n.includes('petrol') || n.includes('diesel') || 
        n.includes('taxi') || n.includes('cab') || n.includes('uber') || n.includes('lyft') || 
        n.includes('ola') || n.includes('rapido') || n.includes('parking') || n.includes('service') || n.includes('auto')) {
        return { id: 'transport', name: 'Transport & Fuel', icon: 'fa-car', color: '#3b82f6' };
    }
    
    // Travel & Transit
    if (n.includes('bus') || n.includes('train') || n.includes('metro') || n.includes('subway') || 
        n.includes('ticket') || n.includes('flight') || n.includes('airline') || n.includes('air') || 
        n.includes('hotel') || n.includes('stay') || n.includes('bnb') || n.includes('trip') || n.includes('irctc')) {
        return { id: 'travel', name: 'Travel & Transit', icon: 'fa-plane', color: '#06b6d4' };
    }
    
    // Bills & Utilities
    if (n.includes('bill') || n.includes('recharge') || n.includes('electric') || n.includes('water') || 
        n.includes('internet') || n.includes('wifi') || n.includes('broadband') || n.includes('mobile') || 
        n.includes('phone') || n.includes('dth') || n.includes('current')) {
        return { id: 'bills', name: 'Bills & Utilities', icon: 'fa-bolt', color: '#f5c842' };
    }
    
    // Housing & Rent
    if (n.includes('rent') || n.includes('home') || n.includes('house') || n.includes('maintenance') || 
        n.includes('society') || n.includes('pg') || n.includes('flat')) {
        return { id: 'housing', name: 'Housing & Rent', icon: 'fa-home', color: '#e8714a' };
    }
    
    // Shopping & Fashion
    if (n.includes('amazon') || n.includes('flipkart') || n.includes('shopping') || n.includes('buy') || 
        n.includes('store') || n.includes('cloth') || n.includes('shoe') || n.includes('wear') || 
        n.includes('jeans') || n.includes('shirt') || n.includes('myntra') || n.includes('dress')) {
        return { id: 'shopping', name: 'Shopping & Retail', icon: 'fa-shopping-cart', color: '#ec4899' };
    }
    
    // Entertainment & Gaming
    if (n.includes('movie') || n.includes('cinema') || n.includes('film') || n.includes('netflix') || 
        n.includes('prime') || n.includes('spotify') || n.includes('subscription') || n.includes('game') || 
        n.includes('steam') || n.includes('playstation') || n.includes('xbox') || n.includes('ott')) {
        return { id: 'entertainment', name: 'Entertainment', icon: 'fa-film', color: '#a855f7' };
    }
    
    // Health & Wellness
    if (n.includes('doctor') || n.includes('medical') || n.includes('pharmacy') || n.includes('med') || 
        n.includes('hospital') || n.includes('gym') || n.includes('fitness') || n.includes('yoga') || 
        n.includes('medicine') || n.includes('lab') || n.includes('test') || n.includes('apollo')) {
        return { id: 'health', name: 'Health & Wellness', icon: 'fa-notes-medical', color: '#10b981' };
    }
    
    // Education & Learning
    if (n.includes('book') || n.includes('course') || n.includes('fee') || n.includes('tuition') || 
        n.includes('school') || n.includes('college') || n.includes('udemy') || n.includes('exam') || 
        n.includes('class') || n.includes('stationer')) {
        return { id: 'education', name: 'Education & Learning', icon: 'fa-graduation-cap', color: '#6366f1' };
    }
    
    // Investment & Savings
    if (n.includes('sip') || n.includes('stock') || n.includes('mutual') || n.includes('fund') || 
        n.includes('crypto') || n.includes('gold') || n.includes('investment') || n.includes('zerodha') || 
        n.includes('groww') || n.includes('savings')) {
        return { id: 'investment', name: 'Investment & Savings', icon: 'fa-chart-line', color: '#14b8a6' };
    }
    
    // Personal Care & Beauty
    if (n.includes('salon') || n.includes('haircut') || n.includes('spa') || n.includes('beauty') || 
        n.includes('cosmetic') || n.includes('grooming') || n.includes('parlor')) {
        return { id: 'personal', name: 'Personal Care', icon: 'fa-scissors', color: '#f43f5e' };
    }
    
    // Default: General & Others
    return { id: 'general', name: 'General & Others', icon: 'fa-receipt', color: '#9ca3af' };
}

function getIconForExpense(name) {
    return getCategoryForExpense(name).icon;
}

function setBudget() {
    const input = document.getElementById('budgetInput');
    if (!input) return;
    const val = parseFloat(input.value);
    if (!isNaN(val) && val >= 0) { 
        expensesData.budget = val; 
        saveAll(); 
        renderExpenses(); 
    }
}

function addExpense() {
    const nameEl = document.getElementById('expenseName');
    const amtEl = document.getElementById('expenseAmount');
    if (!nameEl || !amtEl) return;
    
    const name = nameEl.value.trim();
    const amt = parseFloat(amtEl.value);
    if (!name || isNaN(amt) || amt <= 0) return;
    
    const now = new Date();
    const dateStr = formatCurrentDateTime(now);
    
    const cat = getCategoryForExpense(name);
    
    expensesData.list.unshift({
        id: Date.now(), 
        name: name, 
        amount: amt,
        date: dateStr,
        icon: cat.icon
    });
    
    nameEl.value = ''; 
    amtEl.value = '';
    expensesCurrentPage = 1;
    saveAll(); 
    renderExpenses();
}

function filterExpenses() {
    expensesCurrentPage = 1;
    renderExpenses();
}

function changeExpensesSortOrder(order) {
    expensesSortOrder = order;
    expensesCurrentPage = 1;
    saveAll();
    renderExpenses();
}

function changeExpensesMonthFilter(val) {
    expensesMonthFilter = val;
    expensesCurrentPage = 1;
    renderExpenses();
}

function goToExpensesPage(page) {
    const parsed = parseInt(page);
    if (isNaN(parsed) || parsed < 1) return;
    expensesCurrentPage = parsed;
    renderExpenses();
    const listEl = document.getElementById('expenseList');
    if (listEl && typeof listEl.scrollIntoView === 'function') {
        listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function toggleShowAllExpenses() {
    goToExpensesPage(expensesCurrentPage + 1);
}

function renderExpenses() {
    const searchInput = document.getElementById('expenseSearch');
    const query = searchInput ? searchInput.value.toLowerCase() : '';
    const currentMonthYear = formatCurrentMonthYear();
    
    const sortSel = document.getElementById('selectExpensesSort');
    if (sortSel) sortSel.value = expensesSortOrder;
    
    // Sync month filter dropdown if present
    const monthFilterSel = document.getElementById('selectExpensesMonthFilter');
    if (monthFilterSel) {
        const availMonths = new Set();
        availMonths.add(currentMonthYear);
        expensesData.list.forEach(item => {
            const p = extractDateParts(item.date, item.id);
            availMonths.add(p.monthYearKey);
        });
        const sortedAvail = Array.from(availMonths).sort(compareMonthYearDesc);
        
        let selectHtml = `<option value="current" ${expensesMonthFilter === 'current' ? 'selected' : ''} class="bg-black">This Month (${currentMonthYear})</option>`;
        selectHtml += `<option value="all" ${expensesMonthFilter === 'all' ? 'selected' : ''} class="bg-black">All History (${expensesData.list.length} txns)</option>`;
        sortedAvail.forEach(mKey => {
            if (mKey !== currentMonthYear) {
                selectHtml += `<option value="${mKey}" ${expensesMonthFilter === mKey ? 'selected' : ''} class="bg-black">${mKey}</option>`;
            }
        });
        monthFilterSel.innerHTML = selectHtml;
    }
    
    let filtered = [...expensesData.list];
    if (query) {
        filtered = filtered.filter(item => 
            item.name.toLowerCase().includes(query) || 
            item.date.toLowerCase().includes(query)
        );
    } else {
        if (expensesMonthFilter === 'all') {
            // Show all history
        } else if (expensesMonthFilter === 'current') {
            filtered = filtered.filter(item => isItemInMonthYear(item, currentMonthYear));
        } else {
            filtered = filtered.filter(item => isItemInMonthYear(item, expensesMonthFilter));
        }
    }

    // Apply Sorting strictly based on Transaction Date
    filtered.sort((a, b) => {
        if (expensesSortOrder === 'date-asc') {
            const tA = parseTxDate(a.date);
            const tB = parseTxDate(b.date);
            return (tA - tB) || (a.id - b.id);
        }
        if (expensesSortOrder === 'amount-desc') return b.amount - a.amount;
        if (expensesSortOrder === 'amount-asc') return a.amount - b.amount;
        if (expensesSortOrder === 'name-asc') return a.name.localeCompare(b.name);
        
        // date-desc default: newest transaction date first
        const tA = parseTxDate(a.date);
        const tB = parseTxDate(b.date);
        return (tB - tA) || (b.id - a.id);
    });
    
    const liveMonthItems = expensesData.list.filter(item => isItemInMonthYear(item, currentMonthYear));
    const liveMonthSpent = liveMonthItems.reduce((sum, item) => sum + item.amount, 0);
    
    const remaining = expensesData.budget - liveMonthSpent;
    const percent = expensesData.budget > 0 ? (liveMonthSpent / expensesData.budget) * 100 : 0;
    
    const ring = document.getElementById('ring-progress');
    if (ring) {
        ring.style.strokeDasharray = `${Math.max(0, 100 - percent)}, 100`;
        ring.style.stroke = remaining < 0 ? '#ff3333' : '#00f3ff';
    }
    
    const dispBal = document.getElementById('displayBalance');
    if (dispBal) dispBal.innerText = formatMoney(remaining);
    
    const dispSpent = document.getElementById('displaySpent');
    if (dispSpent) dispSpent.innerText = formatMoney(liveMonthSpent);
    
    const bInput = document.getElementById('budgetInput');
    if (bInput) bInput.value = expensesData.budget;
    
    const listEl = document.getElementById('expenseList');
    if (!listEl) return;
    
    const paginationEl = document.getElementById('expensePagination');
    const emptyState = document.getElementById('emptyState');
    
    listEl.innerHTML = '';
    
    if (filtered.length === 0) {
        if (emptyState) {
            emptyState.classList.remove('hidden');
            const pEl = emptyState.querySelector('p');
            if (pEl) pEl.innerText = query ? "No Match Found" : "No Recent Data";
        }
        if (paginationEl) {
            paginationEl.classList.add('hidden');
            paginationEl.innerHTML = '';
        }
    } else {
        if (emptyState) emptyState.classList.add('hidden');
        
        const totalPages = Math.max(1, Math.ceil(filtered.length / TX_PAGE_SIZE));
        if (expensesCurrentPage > totalPages) expensesCurrentPage = totalPages;
        if (expensesCurrentPage < 1) expensesCurrentPage = 1;
        const offset = (expensesCurrentPage - 1) * TX_PAGE_SIZE;
        const displayList = filtered.slice(offset, offset + TX_PAGE_SIZE);
        
        displayList.forEach(item => {
            listEl.innerHTML += `
                <div class="flex items-center justify-between px-6 py-5 hover:bg-white/[0.03] transition animate-slide-up border-b border-white/5 last:border-0">
                    <div class="flex items-center gap-5">
                        <div class="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-neonBlue">
                            <i class="fa-solid ${item.icon} text-lg"></i>
                        </div>
                        <div>
                            <p class="text-gray-200 text-base font-medium">${item.name}</p>
                            <p class="text-xs font-bold text-neonBlue uppercase tracking-widest mt-0.5 opacity-80">${item.date}</p>
                        </div>
                    </div>
                    <div class="text-right">
                        <p class="text-white font-mono font-bold text-lg">₹${formatMoney(item.amount)}</p>
                        <div class="flex gap-2 justify-end mt-1">
                            <button onclick="openEditTxModal('expense', ${item.id})" class="text-[10px] text-neonBlue hover:text-white transition-colors uppercase">EDIT</button>
                            <span class="text-[10px] text-gray-700">|</span>
                            <button onclick="deleteExpense(${item.id})" class="text-[10px] text-gray-600 hover:text-red-500 transition-colors uppercase">DEL</button>
                        </div>
                    </div>
                </div>`;
        });

        if (paginationEl) {
            paginationEl.innerHTML = buildPaginationHTML(expensesCurrentPage, filtered.length, TX_PAGE_SIZE, 'goToExpensesPage');
            paginationEl.classList.remove('hidden');
        }
    }
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
    if (typeof renderSelfVsOthersSummary === 'function') {
        renderSelfVsOthersSummary();
    }
}

// 2. Category Aggregation Logic
function calculateCategoryBreakdown(expenseList) {
    const categoryTotals = {};
    let totalSpent = 0;
    
    expenseList.forEach(item => {
        const cat = getCategoryForExpense(item.name);
        if (!categoryTotals[cat.id]) {
            categoryTotals[cat.id] = {
                id: cat.id,
                name: cat.name,
                icon: cat.icon,
                color: cat.color,
                spent: 0,
                count: 0
            };
        }
        categoryTotals[cat.id].spent += item.amount;
        categoryTotals[cat.id].count += 1;
        totalSpent += item.amount;
    });
    
    const categories = Object.values(categoryTotals);
    categories.forEach(cat => {
        cat.percent = totalSpent > 0 ? (cat.spent / totalSpent) * 100 : 0;
    });
    
    // Sort descending by highest spending ("in which types a person spends more")
    categories.sort((a, b) => b.spent - a.spent);
    
    return { categories, totalSpent };
}

// 3. View Analytics Modal with 3D Doughnut & Slice Percentage Bars
function showBudgetHistory() {
    const titleEl = document.getElementById('statsModalTitle');
    if (titleEl) titleEl.innerText = "Spending Analytics";
    
    renderAnalyticsModalContent();
    
    const modal = document.getElementById('monthlyStatsModal');
    if (modal) modal.classList.remove('hidden');
}
function switchAnalyticsTab(tab) {
    currentAnalyticsTab = tab;
    renderAnalyticsModalContent();
}

function changeCategoryAnalyticsMonth(mKey) {
    categoryAnalyticsMonth = mKey;
    renderAnalyticsModalContent();
}

function renderAnalyticsModalContent() {
    const listEl = document.getElementById('monthlyStatsList');
    if (!listEl) return;
    listEl.innerHTML = '';
    
    const currentMonthYear = formatCurrentMonthYear();
    
    // Navigation Sub-Header Buttons inside Modal
    let navHtml = `
        <div class="flex gap-2 mb-4 bg-white/5 p-1 rounded-xl border border-white/10">
            <button onclick="switchAnalyticsTab('category')" class="flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${currentAnalyticsTab === 'category' ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,166,35,0.3)]' : 'text-gray-400 hover:text-white'}">Category Breakdown</button>
            <button onclick="switchAnalyticsTab('history')" class="flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${currentAnalyticsTab === 'history' ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,166,35,0.3)]' : 'text-gray-400 hover:text-white'}">Monthly History</button>
        </div>
    `;
    
    if (currentAnalyticsTab === 'category') {
        // Collect all available months from list and historyStats
        const monthKeysSet = new Set();
        monthKeysSet.add(currentMonthYear);
        if (expensesData.historyStats) {
            Object.keys(expensesData.historyStats).forEach(k => {
                const p = parseMonthYearKey(k);
                monthKeysSet.add(`${p.month} ${p.year}`);
            });
        }
        expensesData.list.forEach(item => {
            const p = extractDateParts(item.date, item.id);
            monthKeysSet.add(p.monthYearKey);
        });
        const sortedMonthKeys = Array.from(monthKeysSet).sort(compareMonthYearDesc);
        
        let monthOptionsHtml = `<option value="current" ${categoryAnalyticsMonth === 'current' ? 'selected' : ''} class="bg-black">Current Month (${currentMonthYear})</option>`;
        monthOptionsHtml += `<option value="all" ${categoryAnalyticsMonth === 'all' ? 'selected' : ''} class="bg-black">All Time (${expensesData.list.length} txns)</option>`;
        sortedMonthKeys.forEach(mKey => {
            if (mKey !== currentMonthYear) {
                monthOptionsHtml += `<option value="${mKey}" ${categoryAnalyticsMonth === mKey ? 'selected' : ''} class="bg-black">${mKey}</option>`;
            }
        });

        let filterBarHtml = `
            <div class="mb-4 flex items-center justify-between gap-2 bg-white/5 p-2.5 rounded-xl border border-white/10">
                <span class="text-[10px] text-gray-400 uppercase tracking-widest font-mono font-bold pl-1 flex items-center gap-1">
                    <i data-lucide="calendar" class="w-3.5 h-3.5 text-amber-400"></i> Period:
                </span>
                <select onchange="changeCategoryAnalyticsMonth(this.value)" class="bg-black border border-white/10 rounded-lg px-2.5 py-1 text-xs text-amber-300 font-mono focus:outline-none flex-1 max-w-[210px]">
                    ${monthOptionsHtml}
                </select>
            </div>
        `;

        let targetItems = [];
        if (categoryAnalyticsMonth === 'all') {
            targetItems = [...expensesData.list];
        } else if (categoryAnalyticsMonth === 'current') {
            targetItems = expensesData.list.filter(item => isItemInMonthYear(item, currentMonthYear));
        } else {
            targetItems = expensesData.list.filter(item => isItemInMonthYear(item, categoryAnalyticsMonth));
        }

        const { categories, totalSpent } = calculateCategoryBreakdown(targetItems);
        
        if (categories.length === 0) {
            listEl.innerHTML = navHtml + filterBarHtml + '<p class="text-center text-sm text-gray-500 py-10 uppercase tracking-widest font-mono">No Category Data For Period</p>';
            if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
            return;
        }
        
        // Build Conic Gradient string for 3D Doughnut Chart
        let conicStops = [];
        let currentDeg = 0;
        categories.forEach(cat => {
            const deg = (cat.percent / 100) * 360;
            conicStops.push(`${cat.color} ${currentDeg.toFixed(1)}deg ${(currentDeg + deg).toFixed(1)}deg`);
            currentDeg += deg;
        });
        const conicGradientStyle = `background: conic-gradient(${conicStops.join(', ')});`;
        
        const topCategory = categories[0];
        
        // 3D Doughnut Visual
        let doughnutHtml = `
            <div class="doughnut-3d-wrapper">
                <div class="doughnut-3d-ring" style="${conicGradientStyle}"></div>
                <div class="doughnut-3d-center">
                    <span class="text-[9px] text-gray-400 uppercase tracking-widest font-bold">Spent</span>
                    <span class="text-base font-bold font-mono text-white mt-0.5">₹${formatMoney(totalSpent)}</span>
                    <span class="text-[9px] font-bold text-amber-400 uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full bg-white/5 border border-amber-400/20 truncate max-w-[120px]">
                        ${topCategory.name} (${topCategory.percent.toFixed(0)}%)
                    </span>
                </div>
            </div>
        `;
        
        // Slice-App Style Category Percentage Progress Bars
        let sliceBarsHtml = '<div class="slice-bars-wrapper">';
        categories.forEach(cat => {
            sliceBarsHtml += `
                <div class="slice-bar-card">
                    <div class="slice-bar-header">
                        <div class="slice-bar-info">
                            <div class="slice-bar-icon" style="color: ${cat.color}; border-color: ${cat.color}33; background: ${cat.color}15;">
                                <i class="fa-solid ${cat.icon}"></i>
                            </div>
                            <div>
                                <span class="slice-bar-title">${cat.name}</span>
                                <div class="text-[9px] text-gray-500 font-mono">${cat.count} transaction${cat.count > 1 ? 's' : ''}</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="slice-bar-amount">₹${formatMoney(cat.spent)}</div>
                            <span class="slice-bar-badge" style="color: ${cat.color}; border-color: ${cat.color}40;">${cat.percent.toFixed(1)}%</span>
                        </div>
                    </div>
                    <div class="slice-bar-track">
                        <div class="slice-bar-fill" style="width: ${Math.max(2, cat.percent)}%; background: ${cat.color}; box-shadow: 0 0 10px ${cat.color}80;"></div>
                    </div>
                </div>
            `;
        });
        sliceBarsHtml += '</div>';
        
        listEl.innerHTML = navHtml + filterBarHtml + doughnutHtml + sliceBarsHtml;
        if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
        
    } else {
        // Monthly History Tab
        const monthKeysSet = new Set();
        monthKeysSet.add(currentMonthYear);
        if (expensesData.historyStats) {
            Object.keys(expensesData.historyStats).forEach(k => {
                const p = parseMonthYearKey(k);
                monthKeysSet.add(`${p.month} ${p.year}`);
            });
        }
        expensesData.list.forEach(item => {
            const p = extractDateParts(item.date, item.id);
            monthKeysSet.add(p.monthYearKey);
        });

        const sortedMonthKeys = Array.from(monthKeysSet).sort(compareMonthYearDesc);

        let allData = [];
        sortedMonthKeys.forEach(mKey => {
            const isCurrent = (mKey === currentMonthYear);
            const mItems = expensesData.list.filter(item => isItemInMonthYear(item, mKey));
            const mSpent = mItems.reduce((sum, item) => sum + item.amount, 0);
            
            let mLimit = 0;
            if (isCurrent) {
                mLimit = expensesData.budget;
            } else if (expensesData.historyStats && expensesData.historyStats[mKey]) {
                mLimit = expensesData.historyStats[mKey].limit || 0;
            }

            allData.push({
                month: mKey,
                limit: mLimit,
                spent: mSpent,
                balance: mLimit - mSpent,
                txCount: mItems.length,
                isCurrent
            });
        });

        let topBarHtml = `
            <div class="flex justify-between items-center mb-3 bg-white/5 p-3 rounded-xl border border-white/10">
                <div>
                    <span class="text-xs font-mono font-bold text-white uppercase tracking-wider block">History Timeline</span>
                    <span class="text-[9px] text-gray-400 font-mono uppercase tracking-widest">${allData.length} Month${allData.length > 1 ? 's' : ''} Recorded</span>
                </div>
                <button onclick="closeMonthlyStats(); openPastExpenseModal()" class="text-[11px] text-black font-bold uppercase tracking-wider bg-neonGreen hover:bg-white px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-[0_0_15px_rgba(0,255,157,0.3)] transition">
                    <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Past Month
                </button>
            </div>
        `;

        let historyHtml = '<div class="space-y-3">';
        allData.forEach(d => {
            historyHtml += `
            <div class="bg-white/5 p-5 rounded-xl border ${d.isCurrent ? 'border-neonBlue/30 shadow-[0_0_15px_rgba(0,243,255,0.1)]' : 'border-white/5'} relative">
                <div class="absolute top-4 right-4 flex items-center gap-2">
                    <button onclick="categoryAnalyticsMonth='${d.month}'; switchAnalyticsTab('category')" title="View Breakdown" class="text-[10px] text-amber-400 font-bold uppercase tracking-wider bg-white/5 border border-amber-400/20 px-2 py-1 rounded hover:bg-amber-400/10 flex items-center gap-1">
                        <i data-lucide="pie-chart" class="w-3 h-3"></i> Chart
                    </button>
                    <button onclick="closeMonthlyStats(); openPastExpenseModal('${d.month}')" class="text-[10px] text-neonGreen font-bold uppercase tracking-wider bg-white/5 border border-neonGreen/20 px-2.5 py-1 rounded hover:bg-neonGreen/10 flex items-center gap-1">
                        <i data-lucide="plus" class="w-3 h-3"></i> Add
                    </button>
                </div>
                <div class="flex justify-between items-center mb-3">
                    <span class="text-base font-bold text-white uppercase tracking-widest">${d.month} ${d.isCurrent ? '<span class="text-[9px] bg-neonBlue text-black px-1.5 py-0.5 rounded ml-2 font-mono font-bold">LIVE</span>' : ''}</span>
                    <span class="text-xs font-mono text-gray-400 mr-28">Limit: ₹${formatMoney(d.limit)}</span>
                </div>
                <div class="grid grid-cols-3 gap-2">
                    <div>
                        <p class="text-[9px] text-gray-500 uppercase font-mono">Spent</p>
                        <p class="text-neonRed font-mono font-bold text-sm">₹${formatMoney(d.spent)}</p>
                    </div>
                    <div>
                        <p class="text-[9px] text-gray-500 uppercase font-mono">Balance</p>
                        <p class="${d.balance >= 0 ? 'text-neonGreen' : 'text-neonRed'} font-mono font-bold text-sm">₹${formatMoney(d.balance)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-[9px] text-gray-500 uppercase font-mono">Txns</p>
                        <p class="text-gray-300 font-mono font-bold text-sm">${d.txCount}</p>
                    </div>
                </div>
            </div>`;
        });
        historyHtml += '</div>';
        
        listEl.innerHTML = navHtml + topBarHtml + historyHtml;
        if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
    }
}

function showHistory() { 
    renderHistoryView(expensesData.list, 'Expense History', 'expense'); 
}

function renderHistoryView(dataList, title, mode) {
    const titleEl = document.getElementById('historyModalTitle');
    if (titleEl) titleEl.innerText = title;
    
    const grouped = {};
    dataList.forEach(item => {
        const p = extractDateParts(item.date, item.id);
        const mKey = p.monthYearKey;
        if (!grouped[mKey]) grouped[mKey] = [];
        grouped[mKey].push(item);
    });

    const container = document.getElementById('historyListContainer');
    if (!container) return;
    container.innerHTML = '';
    const sortedMonths = Object.keys(grouped).sort(compareMonthYearDesc);

    if (sortedMonths.length === 0) {
        container.innerHTML = '<p class="text-center text-sm text-gray-500 py-6 uppercase tracking-widest font-mono">No History Available</p>';
    } else {
        sortedMonths.forEach(m => {
            let monthTotal = 0; let txHtml = ''; let dailyGroups = {};
            grouped[m].forEach(t => {
                const amtVal = (mode === 'ledger' && t.type === 'GOT') ? -t.amount : t.amount;
                monthTotal += amtVal;
                let dateKey = t.date.split(',')[0].trim();
                if (!dailyGroups[dateKey]) dailyGroups[dateKey] = { total: 0, list: [] };
                dailyGroups[dateKey].total += amtVal;
                dailyGroups[dateKey].list.push(t);
            });
            const sortedDays = Object.keys(dailyGroups).sort((a, b) => {
                const pA = extractDateParts(a);
                const pB = extractDateParts(b);
                return pB.day - pA.day;
            });
            sortedDays.forEach(day => {
                const dayTotalDisplay = Math.abs(dailyGroups[day].total);
                const dayColor = (mode === 'ledger' && dailyGroups[day].total < 0) ? 'text-red-400' : 'text-neonBlue';
                txHtml += `<div class="bg-white/5 px-3 py-2 mt-2 mb-1 rounded flex justify-between items-center border border-white/5"><span class="text-[10px] font-bold text-gray-400 uppercase tracking-widest">${day}</span><span class="text-[10px] font-mono font-bold ${dayColor}">₹${formatMoney(dayTotalDisplay)}</span></div>`;
                dailyGroups[day].list.forEach(t => {
                    if (mode === 'expense') {
                        txHtml += `<div class="flex justify-between items-center py-2 px-2 border-b border-white/5 last:border-0 pl-4"><div class="flex items-center gap-3"><div class="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-neonBlue/70"><i class="fa-solid ${t.icon || 'fa-receipt'} text-xs"></i></div><div><p class="text-xs text-gray-300 font-bold">${t.name}</p><p class="text-[9px] text-gray-500">${t.date}</p></div></div><div class="text-right flex items-center gap-3"><span class="text-xs font-mono text-white">₹${formatMoney(t.amount)}</span><button onclick="closeHistory(); openEditTxModal('expense', ${t.id})" class="text-[9px] text-neonBlue uppercase">EDIT</button></div></div>`;
                    } else {
                        txHtml += `<div class="flex justify-between items-center py-2 px-2 border-b border-white/5 last:border-0 pl-4"><div><p class="text-xs text-gray-300 font-bold">${t.desc || (t.type==='GAVE'?'Gave':'Got')}</p><p class="text-[9px] font-bold ${t.type==='GAVE'?'text-neonBlue':'text-red-400'}">${t.type} • ${t.date}</p></div><div class="text-right flex items-center gap-3"><span class="text-xs font-mono text-white">₹${formatMoney(t.amount)}</span><button onclick="closeHistory(); openEditTxModal('ledger', ${t.id})" class="text-[9px] text-neonBlue uppercase">EDIT</button></div></div>`;
                    }
                });
            });
            const monthTotalColor = (mode === 'ledger' && monthTotal < 0) ? 'text-red-400' : 'text-neonGreen';
            const safeKey = m.replace(/[^a-zA-Z0-9]/g, '-');
            container.innerHTML += `<div class="bg-white/5 rounded-2xl border border-white/5 overflow-hidden"><button onclick="toggleHistoryMonth('${safeKey}')" class="w-full flex justify-between items-center p-4 bg-white/5 hover:bg-white/10 transition"><div class="text-left"><span class="text-sm font-bold text-white uppercase tracking-widest block">${m}</span></div><div class="flex items-center gap-3 text-right"><div><span class="block ${monthTotalColor} font-mono font-bold text-sm">₹${formatMoney(Math.abs(monthTotal))}</span><span class="block text-[9px] text-gray-500 uppercase tracking-widest">${grouped[m].length} Txns</span></div><i class="fa-solid fa-chevron-down text-gray-500 text-xs transition-transform" id="icon-${safeKey}"></i></div></button><div id="hist-${safeKey}" class="hidden p-2 bg-black/20">${txHtml}</div></div>`;
        });
    }
    const modal = document.getElementById('historyModal');
    if (modal) modal.classList.remove('hidden');
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
}

function toggleHistoryMonth(month) {
    const safeKey = String(month).replace(/[^a-zA-Z0-9]/g, '-');
    const content = document.getElementById(`hist-${safeKey}`);
    const icon = document.getElementById(`icon-${safeKey}`);
    if (!content) return;
    if (content.classList.contains('hidden')) { 
        content.classList.remove('hidden'); 
        if (icon) icon.style.transform = 'rotate(180deg)'; 
    } else { 
        content.classList.add('hidden'); 
        if (icon) icon.style.transform = 'rotate(0deg)'; 
    }
}

function closeHistory() { 
    const modal = document.getElementById('historyModal');
    if (modal) modal.classList.add('hidden'); 
}

function openEditTxModal(mode, id) {
    editingTargetMode = mode;
    editingTxId = id;
    let currentName = "";
    let currentAmt = 0;

    if (mode === 'expense') {
        const item = expensesData.list.find(e => e.id === id);
        if (!item) return;
        currentName = item.name;
        currentAmt = item.amount;
    } else if (mode === 'ledger') {
        let p = peopleData.find(x => x.id === activePersonId);
        let tx = p ? p.transactions.find(t => t.id === id) : null;
        if (!tx) {
            for (let person of peopleData) {
                if (person.transactions) {
                    tx = person.transactions.find(t => t.id === id);
                    if (tx) { p = person; break; }
                }
            }
        }
        if (!tx) return;
        currentName = tx.desc || "";
        currentAmt = tx.amount;
    }

    const nameEl = document.getElementById('editTxNameDesc');
    const amtEl = document.getElementById('editTxAmount');
    if (nameEl) nameEl.value = currentName;
    if (amtEl) amtEl.value = currentAmt;
    
    const modal = document.getElementById('editTxModal');
    if (modal) modal.classList.remove('hidden');
}


function closeEditTxModal() {
    const modal = document.getElementById('editTxModal');
    if (modal) modal.classList.add('hidden');
    editingTargetMode = null;
    editingTxId = null;
}

function submitEditedTx() {
    const nameEl = document.getElementById('editTxNameDesc');
    const amtEl = document.getElementById('editTxAmount');
    if (!nameEl || !amtEl) return;
    
    const newName = nameEl.value.trim();
    const newAmt = parseFloat(amtEl.value);
    if (isNaN(newAmt) || newAmt <= 0) return alert("Please enter a valid amount");

    if (editingTargetMode === 'expense') {
        const item = expensesData.list.find(e => e.id === editingTxId);
        if (item) {
            item.name = newName;
            item.amount = newAmt;
            item.icon = getIconForExpense(newName);
        }
    } else if (editingTargetMode === 'ledger') {
        const p = peopleData.find(x => x.id === activePersonId);
        if (p) {
            const tx = p.transactions.find(t => t.id === editingTxId);
            if (tx) {
                tx.desc = newName;
                tx.amount = newAmt;
            }
        }
    }

    saveAll();
    closeEditTxModal();
    
    if (expensesData.historyStats) {
        Object.keys(expensesData.historyStats).forEach(mKey => {
            const mItems = expensesData.list.filter(item => isItemInMonthYear(item, mKey));
            expensesData.historyStats[mKey].spent = mItems.reduce((sum, i) => sum + i.amount, 0);
        });
    }

    if (location.hash.startsWith('#/expenses')) renderExpenses();
    const p = peopleData.find(x => x.id === activePersonId);
    const detailOverlay = document.getElementById('personDetailOverlay');
    if (p && detailOverlay && detailOverlay.classList.contains('open')) {
        renderPersonDetailsInternal(p);
    }
}

function openPastExpenseModal(targetMonthYear = null) {
    const parsed = parseMonthYearKey(targetMonthYear || formatCurrentMonthYear());
    selectedPastMonth = parsed.month;
    selectedPastYear = parsed.year;
    
    const label = document.getElementById('pastTargetMonthLabel');
    if (label) label.innerText = targetMonthYear ? `Target: ${parsed.month} ${parsed.year}` : `Select Target Period`;
    
    const nameEl = document.getElementById('pastExpenseName');
    const amtEl = document.getElementById('pastExpenseAmount');
    const monthSelect = document.getElementById('pastExpenseMonth');
    const yearSelect = document.getElementById('pastExpenseYear');
    const daySelect = document.getElementById('pastExpenseDay');
    
    if (nameEl) nameEl.value = "";
    if (amtEl) amtEl.value = "";
    
    // Populate Month dropdown (Jan to Dec)
    if (monthSelect) {
        monthSelect.innerHTML = '';
        MONTH_NAMES.forEach(m => {
            monthSelect.innerHTML += `<option value="${m}" class="bg-black text-amber-400" ${m === parsed.month ? 'selected' : ''}>${m}</option>`;
        });
    }

    // Populate Year dropdown (Current year - 5 to Current year + 1)
    if (yearSelect) {
        yearSelect.innerHTML = '';
        const curY = new Date().getFullYear();
        for (let y = curY + 1; y >= curY - 5; y--) {
            yearSelect.innerHTML += `<option value="${y}" class="bg-black text-amber-400" ${y === parsed.year ? 'selected' : ''}>${y}</option>`;
        }
    }
    
    // Populate Date numbers dropdown (1 to 31)
    if (daySelect) {
        daySelect.innerHTML = '';
        const todayNum = new Date().getDate();
        for (let i = 1; i <= 31; i++) {
            daySelect.innerHTML += `<option value="${i}" class="bg-black text-amber-400" ${i === todayNum ? 'selected' : ''}>${i}</option>`;
        }
    }

    const modal = document.getElementById('addPastExpenseModal');
    if (modal) modal.classList.remove('hidden');
    if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
}

function closePastExpenseModal() {
    const modal = document.getElementById('addPastExpenseModal');
    if (modal) modal.classList.add('hidden');
    selectedPastMonth = null;
    selectedPastYear = null;
}

function submitPastExpenseTx() {
    const nameEl = document.getElementById('pastExpenseName');
    const amtEl = document.getElementById('pastExpenseAmount');
    const monthSelect = document.getElementById('pastExpenseMonth');
    const yearSelect = document.getElementById('pastExpenseYear');
    const daySelect = document.getElementById('pastExpenseDay');
    if (!nameEl || !amtEl) return;
    
    const name = nameEl.value.trim();
    const amt = parseFloat(amtEl.value);
    const selectedDay = daySelect ? daySelect.value : '15';
    const selectedMonth = monthSelect ? monthSelect.value : (selectedPastMonth || MONTH_NAMES[new Date().getMonth()]);
    const selectedYear = yearSelect ? parseInt(yearSelect.value) : (selectedPastYear || new Date().getFullYear());
    
    if (!name || isNaN(amt) || amt <= 0) return alert("Valid name and amount required");

    const targetMonthYearKey = `${selectedMonth} ${selectedYear}`;
    const currentMonthYearKey = formatCurrentMonthYear();
    const dateStr = `${selectedDay} ${selectedMonth} ${selectedYear}, 12:00 PM`;
    
    expensesData.list.unshift({
        id: Date.now(),
        name: name,
        amount: amt,
        date: dateStr,
        icon: getIconForExpense(name)
    });

    if (!expensesData.historyStats) expensesData.historyStats = {};
    if (!expensesData.historyStats[targetMonthYearKey]) {
        expensesData.historyStats[targetMonthYearKey] = { 
            limit: targetMonthYearKey === currentMonthYearKey ? expensesData.budget : 0, 
            spent: 0 
        };
    }
    
    // Recalculate spent for this month-year accurately
    const mSpent = expensesData.list.filter(item => isItemInMonthYear(item, targetMonthYearKey)).reduce((sum, i) => sum + i.amount, 0);
    expensesData.historyStats[targetMonthYearKey].spent = mSpent;

    saveAll();
    closePastExpenseModal();
    if (location.hash.startsWith('#/expenses')) renderExpenses();
    showBudgetHistory(); 
}

function showMonthlyStats() {
    showBudgetHistory();
}

function closeMonthlyStats() { 
    const modal = document.getElementById('monthlyStatsModal');
    if (modal) modal.classList.add('hidden'); 
}

function exportCSV() {
    let csv = "Date,Name,Amount\n";
    expensesData.list.forEach(item => csv += `"${item.date}","${item.name}",${item.amount}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url); 
    a.setAttribute('download', `${currentUser ? currentUser.name : 'fincal'}_expenses.csv`); 
    a.click();
}

async function deleteExpense(id) { 
    if (await customConfirm("Delete Expense", "Remove this expense permanently?")) { 
        expensesData.list = expensesData.list.filter(e => e.id !== id); 
        if (expensesData.historyStats) {
            Object.keys(expensesData.historyStats).forEach(mKey => {
                const mItems = expensesData.list.filter(item => isItemInMonthYear(item, mKey));
                expensesData.historyStats[mKey].spent = mItems.reduce((sum, i) => sum + i.amount, 0);
            });
        }
        saveAll(); 
        renderExpenses(); 
    } 
}

async function resetExpenses() { 
    if (await customConfirm("Clear Log", "Wipe all expenses for this month?")) { 
        expensesData.list = []; 
        expensesCurrentPage = 1;
        saveAll(); 
        renderExpenses(); 
    } 
}

// ==========================================================================
// Self vs Others (Normal People & Personal + Myself) Summary, History & Analytics
// ==========================================================================

let svoActiveTab = 'analytics'; // 'analytics' | 'history'
let svoAnalyticsScope = 'current'; // 'current' | 'all' | 'MMM YYYY'

function escapeSvoHtml(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isNormalLedgerPerson(p) {
    return Boolean(p && !p.isGroup && !p.isGeneral && p.id !== 'myself' && (!p.interestMode || p.interestMode === 'none'));
}

function getAllSelfVsOthersMonthKeys() {
    const keys = new Set();
    keys.add(formatCurrentMonthYear());

    if (expensesData && Array.isArray(expensesData.list)) {
        expensesData.list.forEach(item => {
            keys.add(extractDateParts(item.date, item.id).monthYearKey);
        });
    }

    if (expensesData && expensesData.historyStats) {
        Object.keys(expensesData.historyStats).forEach(k => {
            const p = parseMonthYearKey(k);
            keys.add(`${p.month} ${p.year}`);
        });
    }

    if (Array.isArray(peopleData)) {
        peopleData.forEach(p => {
            if ((p.id === 'myself' || isNormalLedgerPerson(p)) && Array.isArray(p.transactions)) {
                p.transactions.forEach(t => {
                    keys.add(extractDateParts(t.date, t.id).monthYearKey);
                });
            }
        });
    }

    return Array.from(keys).sort(compareMonthYearDesc);
}

function calculateSelfVsOthersStats(scope = 'current') {
    const currentMonthYear = formatCurrentMonthYear();
    const effectiveScope = scope === 'current' ? currentMonthYear : scope;
    const isAllTime = effectiveScope === 'all';

    const matchesScope = (item) => isAllTime || isItemInMonthYear(item, effectiveScope);

    const people = Array.isArray(peopleData) ? peopleData : [];
    const expenses = (expensesData && Array.isArray(expensesData.list)) ? expensesData.list : [];

    const myselfPerson = people.find(p => p.id === 'myself');
    const myselfNameLower = (myselfPerson && myselfPerson.name ? myselfPerson.name : 'Myself').trim().toLowerCase();

    const normalPeople = people.filter(isNormalLedgerPerson);
    const normalNames = new Set(normalPeople.map(p => (p.name || '').trim().toLowerCase()));
    const groupNames = new Set(people.filter(p => p && p.isGroup).map(p => (p.name || '').trim().toLowerCase()));

    let othersGave = 0;
    let othersGot = 0;
    let othersGaveCount = 0;
    let othersGotCount = 0;
    const personBreakdownMap = new Map();

    normalPeople.forEach(p => {
        let pGave = 0;
        let pGot = 0;
        let pGaveCount = 0;
        let pGotCount = 0;
        (p.transactions || []).forEach(t => {
            if (!matchesScope(t)) return;
            const amt = parseFloat(t.amount) || 0;
            if (t.type === 'GAVE') {
                pGave += amt;
                pGaveCount += 1;
                othersGave += amt;
                othersGaveCount += 1;
            } else if (t.type === 'GOT') {
                pGot += amt;
                pGotCount += 1;
                othersGot += amt;
                othersGotCount += 1;
            }
        });
        if (pGave > 0 || pGot > 0) {
            personBreakdownMap.set(p.id, {
                id: p.id,
                name: p.name,
                gave: pGave,
                got: pGot,
                net: pGave - pGot,
                gaveCount: pGaveCount,
                gotCount: pGotCount
            });
        }
    });

    let myselfGave = 0;
    let myselfGot = 0;
    let myselfGaveCount = 0;
    let myselfGotCount = 0;
    if (myselfPerson && Array.isArray(myselfPerson.transactions)) {
        myselfPerson.transactions.forEach(t => {
            if (!matchesScope(t)) return;
            const amt = parseFloat(t.amount) || 0;
            if (t.type === 'GAVE') {
                myselfGave += amt;
                myselfGaveCount += 1;
            } else if (t.type === 'GOT') {
                myselfGot += amt;
                myselfGotCount += 1;
            }
        });
    }

    let directPersonal = 0;
    let directPersonalCount = 0;
    let unlinkedTransfers = 0;
    let unlinkedTransferCount = 0;

    expenses.forEach(item => {
        if (!matchesScope(item)) return;
        const amt = parseFloat(item.amount) || 0;
        const isMirror = item.icon === 'fa-money-bill-transfer' && /^subtracted from /i.test(item.name || '');

        if (isMirror) {
            const target = (item.name || '').replace(/^subtracted from /i, '').trim().toLowerCase();
            if (target === 'myself' || target === myselfNameLower || normalNames.has(target) || groupNames.has(target)) {
                // Already accounted for through People tab ledgers (Myself, Normal, or Group split members)
                return;
            }
            // Orphaned transfer entry (e.g. ledger was deleted later)
            unlinkedTransfers += amt;
            unlinkedTransferCount += 1;
            return;
        }

        directPersonal += amt;
        directPersonalCount += 1;
    });

    const selfSpent = directPersonal + myselfGave;
    const othersNet = othersGave - othersGot;
    const combinedTotal = selfSpent + othersGave;
    const selfPercent = combinedTotal > 0 ? (selfSpent / combinedTotal) * 100 : 0;
    const othersPercent = combinedTotal > 0 ? (othersGave / combinedTotal) * 100 : 0;

    const normalBreakdown = Array.from(personBreakdownMap.values())
        .sort((a, b) => (b.gave - a.gave) || (b.got - a.got));

    return {
        scope: effectiveScope,
        isAllTime,
        othersGave,
        othersGot,
        othersNet,
        othersGaveCount,
        othersGotCount,
        normalPeopleCount: normalBreakdown.filter(p => p.gave > 0).length,
        normalBreakdown,
        myselfGave,
        myselfGot,
        myselfGaveCount,
        myselfGotCount,
        directPersonal,
        directPersonalCount,
        selfSpent,
        combinedTotal,
        selfPercent,
        othersPercent,
        unlinkedTransfers,
        unlinkedTransferCount
    };
}

function renderSelfVsOthersSummary() {
    const card = document.getElementById('selfVsOthersCard');
    if (!card) return;

    const currentMonthYear = formatCurrentMonthYear();
    const stats = calculateSelfVsOthersStats(currentMonthYear);

    const monthLabel = document.getElementById('svoCurrentMonthLabel');
    if (monthLabel) monthLabel.innerText = currentMonthYear;

    const othersAmtEl = document.getElementById('svoOthersGave');
    if (othersAmtEl) othersAmtEl.innerText = formatMoney(stats.othersGave);

    const othersPctEl = document.getElementById('svoOthersPercent');
    if (othersPctEl) othersPctEl.innerText = `${Math.round(stats.othersPercent)}%`;

    const othersSubEl = document.getElementById('svoOthersSub');
    if (othersSubEl) {
        if (stats.othersGot > 0) {
            othersSubEl.innerText = `Got: ₹${formatMoney(stats.othersGot)} • Net: ₹${formatMoney(stats.othersNet)}`;
        } else if (stats.normalPeopleCount > 0) {
            othersSubEl.innerText = `${stats.normalPeopleCount} normal ${stats.normalPeopleCount === 1 ? 'person' : 'people'}`;
        } else {
            othersSubEl.innerText = 'Gave • Normal only';
        }
    }

    const selfAmtEl = document.getElementById('svoSelfSpent');
    if (selfAmtEl) selfAmtEl.innerText = formatMoney(stats.selfSpent);

    const selfPctEl = document.getElementById('svoSelfPercent');
    if (selfPctEl) selfPctEl.innerText = `${Math.round(stats.selfPercent)}%`;

    const selfSubEl = document.getElementById('svoSelfSub');
    if (selfSubEl) {
        selfSubEl.innerText = `Personal: ₹${formatMoney(stats.directPersonal)} + Myself: ₹${formatMoney(stats.myselfGave)}`;
    }

    const barOthers = document.getElementById('svoBarOthers');
    const barSelf = document.getElementById('svoBarSelf');
    if (barOthers) barOthers.style.width = `${stats.othersPercent.toFixed(1)}%`;
    if (barSelf) barSelf.style.width = `${stats.selfPercent.toFixed(1)}%`;

    const combinedEl = document.getElementById('svoCombinedTotal');
    if (combinedEl) combinedEl.innerText = `Total: ₹${formatMoney(stats.combinedTotal)}`;
}

function openSelfVsOthersHistory(defaultTab = 'history', monthKey = null) {
    svoActiveTab = defaultTab === 'analytics' ? 'analytics' : 'history';
    if (monthKey) {
        svoAnalyticsScope = monthKey === formatCurrentMonthYear() ? 'current' : monthKey;
    } else if (!svoAnalyticsScope) {
        svoAnalyticsScope = 'current';
    }
    renderSelfVsOthersModal();
    const modal = document.getElementById('selfVsOthersModal');
    if (modal) modal.classList.remove('hidden');
}

function closeSelfVsOthersHistory() {
    const modal = document.getElementById('selfVsOthersModal');
    if (modal) modal.classList.add('hidden');
}

function switchSvoTab(tab) {
    svoActiveTab = tab;
    renderSelfVsOthersModal();
}

function changeSvoAnalyticsMonth(val) {
    svoAnalyticsScope = val;
    renderSelfVsOthersModal();
}

function viewSvoMonthAnalytics(monthKey) {
    const currentMonthYear = formatCurrentMonthYear();
    svoAnalyticsScope = monthKey === currentMonthYear ? 'current' : monthKey;
    svoActiveTab = 'analytics';
    renderSelfVsOthersModal();
}

function toggleSvoHistoryMonth(safeKey) {
    const content = document.getElementById(`svo-hist-${safeKey}`);
    const icon = document.getElementById(`svo-icon-${safeKey}`);
    if (!content) return;
    const isHidden = content.classList.contains('hidden');
    if (isHidden) {
        content.classList.remove('hidden');
        if (icon) icon.style.transform = 'rotate(180deg)';
    } else {
        content.classList.add('hidden');
        if (icon) icon.style.transform = 'rotate(0deg)';
    }
}

function renderSelfVsOthersModal() {
    const body = document.getElementById('selfVsOthersModalBody');
    if (!body) return;

    const currentMonthYear = formatCurrentMonthYear();
    const allMonthKeys = getAllSelfVsOthersMonthKeys();

    const navHtml = `
        <div class="flex gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <button onclick="switchSvoTab('analytics')" class="flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${svoActiveTab === 'analytics' ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,166,35,0.3)]' : 'text-gray-400 hover:text-white'}">Analytics</button>
            <button onclick="switchSvoTab('history')" class="flex-1 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${svoActiveTab === 'history' ? 'bg-sky-400 text-black shadow-[0_0_10px_rgba(56,189,248,0.3)]' : 'text-gray-400 hover:text-white'}">Monthly History</button>
        </div>
    `;

    if (svoActiveTab === 'analytics') {
        const stats = calculateSelfVsOthersStats(svoAnalyticsScope);

        let monthOptionsHtml = `<option value="current" ${svoAnalyticsScope === 'current' ? 'selected' : ''} class="bg-black">Current Month (${currentMonthYear})</option>`;
        monthOptionsHtml += `<option value="all" ${svoAnalyticsScope === 'all' ? 'selected' : ''} class="bg-black">All Time</option>`;
        allMonthKeys.forEach(mKey => {
            if (mKey !== currentMonthYear) {
                monthOptionsHtml += `<option value="${escapeSvoHtml(mKey)}" ${svoAnalyticsScope === mKey ? 'selected' : ''} class="bg-black">${escapeSvoHtml(mKey)}</option>`;
            }
        });

        const filterBarHtml = `
            <div class="flex items-center justify-between gap-2 bg-white/5 p-2.5 rounded-xl border border-white/10">
                <span class="text-[10px] text-gray-400 uppercase tracking-widest font-mono font-bold pl-1 flex items-center gap-1">
                    <i data-lucide="calendar" class="w-3.5 h-3.5 text-amber-400"></i> Period:
                </span>
                <select onchange="changeSvoAnalyticsMonth(this.value)" class="bg-black border border-white/10 rounded-lg px-2.5 py-1 text-xs text-amber-300 font-mono focus:outline-none flex-1 max-w-[210px]">
                    ${monthOptionsHtml}
                </select>
            </div>
        `;

        if (stats.combinedTotal <= 0 && stats.othersGot <= 0 && stats.myselfGot <= 0 && stats.unlinkedTransfers <= 0) {
            body.innerHTML = navHtml + filterBarHtml + `
                <div class="py-12 text-center">
                    <i class="fa-solid fa-chart-pie text-4xl text-gray-700 mb-3"></i>
                    <p class="text-xs text-gray-500 uppercase tracking-widest font-mono">No Self or Normal Ledger Data For Period</p>
                </div>
            `;
            if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
            return;
        }

        // 3D Doughnut comparing Direct Personal (amber), Myself Ledger (mint), Others Normal (sky)
        const totalForChart = stats.directPersonal + stats.myselfGave + stats.othersGave;
        const segments = [
            { label: 'Personal', value: stats.directPersonal, color: '#f5a623' },
            { label: 'Myself', value: stats.myselfGave, color: '#4ade80' },
            { label: 'Others', value: stats.othersGave, color: '#38bdf8' }
        ].filter(s => s.value > 0);

        let conicStops = [];
        let degAcc = 0;
        segments.forEach(seg => {
            const deg = totalForChart > 0 ? (seg.value / totalForChart) * 360 : 0;
            conicStops.push(`${seg.color} ${degAcc.toFixed(1)}deg ${(degAcc + deg).toFixed(1)}deg`);
            degAcc += deg;
        });
        const ringStyle = conicStops.length > 0
            ? `background: conic-gradient(${conicStops.join(', ')});`
            : `background: rgba(255,255,255,0.08);`;

        const dominantLabel = stats.selfSpent >= stats.othersGave
            ? `Self ${stats.selfPercent.toFixed(0)}%`
            : `Gave to Others ${stats.othersPercent.toFixed(0)}%`;
        const dominantClass = stats.selfSpent >= stats.othersGave ? 'text-amber-400 border-amber-400/25' : 'text-sky-400 border-sky-400/25';

        const doughnutHtml = `
            <div class="doughnut-3d-wrapper">
                <div class="doughnut-3d-ring" style="${ringStyle}"></div>
                <div class="doughnut-3d-center">
                    <span class="text-[9px] text-gray-400 uppercase tracking-widest font-bold">Combined</span>
                    <span class="text-base font-bold font-mono text-white mt-0.5">₹${formatMoney(stats.combinedTotal)}</span>
                    <span class="text-[9px] font-bold uppercase tracking-wider mt-1 px-2 py-0.5 rounded-full bg-white/5 border ${dominantClass}">
                        ${dominantLabel}
                    </span>
                </div>
            </div>
        `;

        const kpiHtml = `
            <div class="grid grid-cols-3 gap-2">
                <div class="bg-white/5 border border-amber-400/20 rounded-2xl p-3 text-center">
                    <p class="text-[9px] text-amber-400 uppercase font-mono font-bold">Self</p>
                    <p class="text-xs font-mono font-bold text-white mt-1">₹${formatMoney(stats.selfSpent)}</p>
                    <p class="text-[9px] text-gray-500 font-mono mt-0.5">${stats.selfPercent.toFixed(1)}%</p>
                </div>
                <div class="bg-white/5 border border-sky-400/20 rounded-2xl p-3 text-center">
                    <p class="text-[9px] text-sky-400 uppercase font-mono font-bold">Gave to Others</p>
                    <p class="text-xs font-mono font-bold text-white mt-1">₹${formatMoney(stats.othersGave)}</p>
                    <p class="text-[9px] text-gray-500 font-mono mt-0.5">${stats.othersPercent.toFixed(1)}%</p>
                </div>
                <div class="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
                    <p class="text-[9px] text-gray-400 uppercase font-mono font-bold">Net Owed</p>
                    <p class="text-xs font-mono font-bold ${stats.othersNet > 0 ? 'text-sky-300' : (stats.othersNet < 0 ? 'text-red-400' : 'text-gray-300')} mt-1">${stats.othersNet < 0 ? '-' : ''}₹${formatMoney(Math.abs(stats.othersNet))}</p>
                    <p class="text-[9px] text-gray-500 font-mono mt-0.5">Got ₹${formatMoney(stats.othersGot)}</p>
                </div>
            </div>
        `;

        const directPct = stats.combinedTotal > 0 ? (stats.directPersonal / stats.combinedTotal) * 100 : 0;
        const myselfPct = stats.combinedTotal > 0 ? (stats.myselfGave / stats.combinedTotal) * 100 : 0;

        const sourceCardsHtml = `
            <div class="slice-bars-wrapper">
                <div class="slice-bar-card">
                    <div class="slice-bar-header">
                        <div class="slice-bar-info">
                            <div class="slice-bar-icon" style="color: #f5a623; border-color: #f5a62333; background: #f5a62315;">
                                <i class="fa-solid fa-wallet"></i>
                            </div>
                            <div>
                                <span class="slice-bar-title">Personal Expenses</span>
                                <div class="text-[9px] text-gray-500 font-mono">${stats.directPersonalCount} expense${stats.directPersonalCount === 1 ? '' : 's'} (excl. ledger mirrors)</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="slice-bar-amount">₹${formatMoney(stats.directPersonal)}</div>
                            <span class="slice-bar-badge" style="color: #f5a623; border-color: #f5a62340;">${directPct.toFixed(1)}%</span>
                        </div>
                    </div>
                    <div class="slice-bar-track">
                        <div class="slice-bar-fill" style="width: ${stats.directPersonal > 0 ? Math.max(2, directPct) : 0}%; background: #f5a623; box-shadow: 0 0 10px #f5a62380;"></div>
                    </div>
                </div>

                <div class="slice-bar-card">
                    <div class="slice-bar-header">
                        <div class="slice-bar-info">
                            <div class="slice-bar-icon" style="color: #4ade80; border-color: #4ade8033; background: #4ade8015;">
                                <i class="fa-solid fa-user"></i>
                            </div>
                            <div>
                                <span class="slice-bar-title">Myself Ledger</span>
                                <div class="text-[9px] text-gray-500 font-mono">${stats.myselfGaveCount} gave${stats.myselfGot > 0 ? ` • Got ₹${formatMoney(stats.myselfGot)}` : ''}</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="slice-bar-amount">₹${formatMoney(stats.myselfGave)}</div>
                            <span class="slice-bar-badge" style="color: #4ade80; border-color: #4ade8040;">${myselfPct.toFixed(1)}%</span>
                        </div>
                    </div>
                    <div class="slice-bar-track">
                        <div class="slice-bar-fill" style="width: ${stats.myselfGave > 0 ? Math.max(2, myselfPct) : 0}%; background: #4ade80; box-shadow: 0 0 10px #4ade8080;"></div>
                    </div>
                </div>

                <div class="slice-bar-card">
                    <div class="slice-bar-header">
                        <div class="slice-bar-info">
                            <div class="slice-bar-icon" style="color: #38bdf8; border-color: #38bdf833; background: #38bdf815;">
                                <i class="fa-solid fa-users"></i>
                            </div>
                            <div>
                                <span class="slice-bar-title">Gave to Others</span>
                                <div class="text-[9px] text-gray-500 font-mono">${stats.othersGaveCount} gave • ${stats.normalPeopleCount} active</div>
                            </div>
                        </div>
                        <div class="text-right">
                            <div class="slice-bar-amount">₹${formatMoney(stats.othersGave)}</div>
                            <span class="slice-bar-badge" style="color: #38bdf8; border-color: #38bdf840;">${stats.othersPercent.toFixed(1)}%</span>
                        </div>
                    </div>
                    <div class="slice-bar-track">
                        <div class="slice-bar-fill" style="width: ${stats.othersGave > 0 ? Math.max(2, stats.othersPercent) : 0}%; background: #38bdf8; box-shadow: 0 0 10px #38bdf880;"></div>
                    </div>
                </div>
            </div>
        `;

        // Per-person Normal breakdown
        let peopleListHtml = '';
        if (stats.normalBreakdown.length > 0) {
            peopleListHtml = `
                <div class="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                    <div class="flex justify-between items-center">
                        <h4 class="text-[10px] font-bold uppercase tracking-widest text-sky-400 font-mono">Normal People Breakdown</h4>
                        <span class="text-[9px] text-gray-500 font-mono">${stats.normalBreakdown.length} ${stats.normalBreakdown.length === 1 ? 'person' : 'people'}</span>
                    </div>
                    <div class="space-y-2.5">
                        ${stats.normalBreakdown.map(p => {
                            const share = stats.othersGave > 0 ? (p.gave / stats.othersGave) * 100 : 0;
                            return `
                                <div class="space-y-1">
                                    <div class="flex justify-between items-center text-xs">
                                        <span class="text-gray-200 font-semibold truncate pr-2">${escapeSvoHtml(p.name)}</span>
                                        <div class="text-right font-mono shrink-0">
                                            <span class="text-sky-300 font-bold">₹${formatMoney(p.gave)}</span>
                                            <span class="text-[9px] text-gray-500 ml-1">(${share.toFixed(0)}%)</span>
                                        </div>
                                    </div>
                                    <div class="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                                        <div class="h-full rounded-full" style="width: ${p.gave > 0 ? Math.max(2, share) : 0}%; background: #38bdf8;"></div>
                                    </div>
                                    <div class="flex justify-between text-[9px] font-mono text-gray-500">
                                        <span>Got: ₹${formatMoney(p.got)}</span>
                                        <span class="${p.net > 0 ? 'text-sky-400/80' : (p.net < 0 ? 'text-red-400/80' : 'text-gray-500')}">Net: ${p.net < 0 ? '-' : ''}₹${formatMoney(Math.abs(p.net))}</span>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        // Up to 6-month trend comparison chart
        const trendMonthKeys = allMonthKeys.slice(0, 6).reverse();
        let trendHtml = '';
        if (trendMonthKeys.length >= 2) {
            const trendStats = trendMonthKeys.map(mKey => {
                const s = calculateSelfVsOthersStats(mKey);
                const parsed = parseMonthYearKey(mKey);
                return { mKey, shortLabel: `${parsed.month}`, yearShort: String(parsed.year).slice(-2), self: s.selfSpent, others: s.othersGave };
            });
            const maxVal = Math.max(1, ...trendStats.flatMap(t => [t.self, t.others]));
            trendHtml = `
                <div class="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <div class="flex items-center justify-between mb-1">
                        <h4 class="text-[10px] font-bold uppercase tracking-widest text-gray-300 font-mono">Monthly Trend</h4>
                        <div class="flex items-center gap-3 text-[9px] font-mono text-gray-400">
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-amber-400 inline-block"></span>Self</span>
                            <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-sky-400 inline-block"></span>Gave to Others</span>
                        </div>
                    </div>
                    <div class="svo-trend-grid">
                        ${trendStats.map(t => {
                            const oHeight = Math.round((t.others / maxVal) * 72);
                            const sHeight = Math.round((t.self / maxVal) * 72);
                            const isSelected = (svoAnalyticsScope === 'current' && t.mKey === currentMonthYear) || svoAnalyticsScope === t.mKey;
                            return `
                                <div onclick="viewSvoMonthAnalytics('${escapeSvoHtml(t.mKey)}')" class="svo-trend-col" title="${escapeSvoHtml(t.mKey)} — Self: ₹${formatMoney(t.self)}, Gave to Others: ₹${formatMoney(t.others)}">
                                    <div class="svo-trend-bars">
                                        <div class="svo-trend-bar" style="height: ${t.self > 0 ? Math.max(4, sHeight) : 2}px; background: #f5a623; opacity: ${t.self > 0 ? 1 : 0.2};"></div>
                                        <div class="svo-trend-bar" style="height: ${t.others > 0 ? Math.max(4, oHeight) : 2}px; background: #38bdf8; opacity: ${t.others > 0 ? 1 : 0.2};"></div>
                                    </div>
                                    <span class="text-[9px] font-mono uppercase ${isSelected ? 'text-amber-400 font-bold' : 'text-gray-500'}">${escapeSvoHtml(t.shortLabel)}</span>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        }

        const noteHtml = stats.unlinkedTransfers > 0 ? `
            <p class="text-[10px] text-gray-500 font-mono text-center px-2">
                Note: ₹${formatMoney(stats.unlinkedTransfers)} (${stats.unlinkedTransferCount} deleted/unlinked ledger transfer${stats.unlinkedTransferCount === 1 ? '' : 's'}) excluded from Self &amp; Normal totals.
            </p>
        ` : '';

        body.innerHTML = navHtml + filterBarHtml + doughnutHtml + kpiHtml + sourceCardsHtml + peopleListHtml + trendHtml + noteHtml;
    } else {
        // Monthly History Tab
        const monthlyRows = allMonthKeys.map(mKey => ({
            mKey,
            isCurrent: mKey === currentMonthYear,
            stats: calculateSelfVsOthersStats(mKey)
        }));

        const nonZeroMonths = monthlyRows.filter(r => r.stats.combinedTotal > 0 || r.stats.othersGot > 0);
        const avgSelf = nonZeroMonths.length > 0 ? nonZeroMonths.reduce((s, r) => s + r.stats.selfSpent, 0) / nonZeroMonths.length : 0;
        const avgOthers = nonZeroMonths.length > 0 ? nonZeroMonths.reduce((s, r) => s + r.stats.othersGave, 0) / nonZeroMonths.length : 0;
        const highestSelfRow = nonZeroMonths.length > 0
            ? nonZeroMonths.reduce((best, r) => r.stats.selfSpent > best.stats.selfSpent ? r : best, nonZeroMonths[0])
            : null;

        const insightHtml = `
            <div class="bg-white/5 border border-white/10 rounded-2xl p-3.5 grid grid-cols-3 gap-2 text-center">
                <div>
                    <p class="text-[9px] text-gray-400 uppercase font-mono">Avg Self/Mo</p>
                    <p class="text-xs font-mono font-bold text-amber-400 mt-0.5">₹${formatMoney(avgSelf)}</p>
                </div>
                <div>
                    <p class="text-[9px] text-gray-400 uppercase font-mono">Avg Others/Mo</p>
                    <p class="text-xs font-mono font-bold text-sky-400 mt-0.5">₹${formatMoney(avgOthers)}</p>
                </div>
                <div>
                    <p class="text-[9px] text-gray-400 uppercase font-mono">Peak Self</p>
                    <p class="text-[11px] font-mono font-bold text-white mt-0.5 truncate">${highestSelfRow && highestSelfRow.stats.selfSpent > 0 ? escapeSvoHtml(highestSelfRow.mKey) : '—'}</p>
                </div>
            </div>
        `;

        const cardsHtml = monthlyRows.map(row => {
            const s = row.stats;
            const safeKey = row.mKey.replace(/[^a-zA-Z0-9]/g, '-');
            const detailPeopleHtml = s.normalBreakdown.length > 0
                ? s.normalBreakdown.map(p => `
                    <div class="flex justify-between items-center text-[11px] py-1.5 border-b border-white/5 last:border-0">
                        <span class="text-gray-300 truncate pr-2">${escapeSvoHtml(p.name)}</span>
                        <span class="font-mono shrink-0">
                            <span class="text-sky-300 font-bold">Gave ₹${formatMoney(p.gave)}</span>
                            ${p.got > 0 ? `<span class="text-gray-500"> • Got ₹${formatMoney(p.got)}</span>` : ''}
                        </span>
                    </div>
                `).join('')
                : `<p class="text-[10px] text-gray-500 font-mono py-1">No normal people transactions this month.</p>`;

            return `
                <div class="bg-white/5 rounded-2xl border ${row.isCurrent ? 'border-amber-400/30 shadow-[0_0_15px_rgba(245,166,35,0.08)]' : 'border-white/10'} overflow-hidden">
                    <div class="p-4 space-y-3">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="text-sm font-bold text-white uppercase tracking-widest truncate">${escapeSvoHtml(row.mKey)}</span>
                                ${row.isCurrent ? '<span class="text-[9px] bg-amber-500 text-black px-1.5 py-0.5 rounded font-mono font-bold shrink-0">LIVE</span>' : ''}
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <button onclick="viewSvoMonthAnalytics('${escapeSvoHtml(row.mKey)}')" class="text-[10px] text-amber-400 font-bold uppercase tracking-wider bg-white/5 border border-amber-400/25 px-2.5 py-1 rounded-lg hover:bg-amber-400/10 flex items-center gap-1">
                                    <i data-lucide="pie-chart" class="w-3 h-3"></i> Chart
                                </button>
                                <button onclick="toggleSvoHistoryMonth('${safeKey}')" class="w-7 h-7 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white">
                                    <i class="fa-solid fa-chevron-down text-[10px] transition-transform" id="svo-icon-${safeKey}"></i>
                                </button>
                            </div>
                        </div>

                        <div class="grid grid-cols-2 gap-2.5">
                            <div class="bg-black/25 rounded-xl p-2.5 border border-amber-400/15">
                                <p class="text-[9px] text-amber-400 uppercase font-mono font-bold">Self</p>
                                <p class="text-sm font-mono font-bold text-white mt-0.5">₹${formatMoney(s.selfSpent)}</p>
                                <p class="text-[9px] text-gray-500 font-mono truncate">P: ₹${formatMoney(s.directPersonal)} + M: ₹${formatMoney(s.myselfGave)}</p>
                            </div>
                            <div class="bg-black/25 rounded-xl p-2.5 border border-sky-400/15">
                                <p class="text-[9px] text-sky-400 uppercase font-mono font-bold">Gave to Others</p>
                                <p class="text-sm font-mono font-bold text-white mt-0.5">₹${formatMoney(s.othersGave)}</p>
                                <p class="text-[9px] text-gray-500 font-mono truncate">Got ₹${formatMoney(s.othersGot)} • Net ₹${formatMoney(s.othersNet)}</p>
                            </div>
                        </div>

                        <div class="space-y-1">
                            <div class="svo-split-track">
                                <div class="svo-split-self" style="width: ${s.selfPercent.toFixed(1)}%"></div>
                                <div class="svo-split-others" style="width: ${s.othersPercent.toFixed(1)}%"></div>
                            </div>
                            <div class="flex justify-between text-[9px] font-mono text-gray-500">
                                <span>Self ${s.selfPercent.toFixed(0)}%</span>
                                <span>Total ₹${formatMoney(s.combinedTotal)}</span>
                                <span>Gave to Others ${s.othersPercent.toFixed(0)}%</span>
                            </div>
                        </div>
                    </div>

                    <div id="svo-hist-${safeKey}" class="hidden px-4 pb-4 pt-2 border-t border-white/10 bg-black/25 space-y-2.5">
                        <div class="flex justify-between text-[10px] font-mono">
                            <span class="text-gray-400">Direct Personal (${s.directPersonalCount})</span>
                            <span class="text-amber-300 font-bold">₹${formatMoney(s.directPersonal)}</span>
                        </div>
                        <div class="flex justify-between text-[10px] font-mono">
                            <span class="text-gray-400">Myself Ledger (${s.myselfGaveCount} gave)</span>
                            <span class="text-emerald-400 font-bold">₹${formatMoney(s.myselfGave)}</span>
                        </div>
                        <div class="pt-1.5 border-t border-white/5">
                            <p class="text-[9px] text-sky-400 uppercase font-mono font-bold mb-1">Normal People Details</p>
                            ${detailPeopleHtml}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        body.innerHTML = navHtml + insightHtml + `<div class="space-y-3">${cardsHtml}</div>`;
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('selfVsOthersModal');
        if (modal && !modal.classList.contains('hidden')) {
            closeSelfVsOthersHistory();
        }
    }
});
