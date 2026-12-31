/* FinCaL Production Server: Express API + MongoDB + Static Frontend */

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const crypto = require('crypto');
const dns = require('dns');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fincal';

// --- Production Middlewares ---
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve static frontend files directly
app.use(express.static(path.join(__dirname)));

// --- MongoDB Schemas & Models ---
const userSchema = new mongoose.Schema({
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, trim: true, lowercase: true, unique: true, sparse: true, index: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true, index: true },
    pin: { type: String, required: true, trim: true }
}, { timestamps: true });

// --- Security & Validation Helpers ---
function hashPin(pin) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex');
    return `scrypt$${salt}$${derived}`;
}

function verifyPin(pin, stored) {
    const plain = String(pin || '');
    const saved = String(stored || '');
    if (saved.startsWith('scrypt$')) {
        const parts = saved.split('$');
        if (parts.length !== 3) return { match: false, needsUpgrade: false };
        const [, salt, hashHex] = parts;
        const derivedBuf = crypto.scryptSync(plain, salt, 32);
        const hashBuf = Buffer.from(hashHex, 'hex');
        if (derivedBuf.length !== hashBuf.length) return { match: false, needsUpgrade: false };
        return { match: crypto.timingSafeEqual(derivedBuf, hashBuf), needsUpgrade: false };
    }
    // Legacy plaintext 4-digit PIN compatibility (auto-upgraded on successful login)
    const a = Buffer.from(plain);
    const b = Buffer.from(saved);
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);
    return { match, needsUpgrade: match };
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || '').trim().toLowerCase());
}

function isValidUsername(username) {
    return /^[a-z0-9._-]{3,24}$/.test(String(username || '').trim().toLowerCase());
}

function isValidPin(pin) {
    return /^\d{4}$/.test(String(pin || '').trim());
}

function toSafeUser(user) {
    return {
        id: user.id,
        name: user.name,
        username: user.username || '',
        email: user.email || '',
        createdAt: user.createdAt
    };
}

function generateUsernameCandidates(name, email, preferredUsername) {
    const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    const cleanWithSep = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_').replace(/^[._-]+|[._-]+$/g, '');

    const rawCandidates = [];
    const nameParts = String(name || '').trim().toLowerCase().split(/\s+/).map(clean).filter(Boolean);
    const emailLocal = cleanWithSep(String(email || '').split('@')[0] || '');
    const pref = cleanWithSep(preferredUsername || '');
    const yearShort = String(new Date().getFullYear()).slice(-2);

    if (pref && pref.length >= 3) {
        rawCandidates.push(`${pref}_${yearShort}`, `${pref}1`, `${pref}_01`, `${pref}_fin`, `${pref}99`);
    }
    if (nameParts.length >= 2) {
        const first = nameParts[0];
        const last = nameParts[nameParts.length - 1];
        rawCandidates.push(`${first}_${last}`, `${first}.${last}`, `${first}${last.slice(0, 2)}`, `${first}_${last.slice(0, 1)}${yearShort}`);
    } else if (nameParts.length === 1) {
        const first = nameParts[0];
        rawCandidates.push(first, `${first}_${yearShort}`, `${first}_fin`, `${first}01`, `${first}_07`);
    }
    if (emailLocal && emailLocal.length >= 3) {
        rawCandidates.push(emailLocal, `${emailLocal}_${yearShort}`, `${emailLocal}1`);
    }

    const seen = new Set();
    const out = [];
    for (const c of rawCandidates) {
        const normalized = c.slice(0, 24).replace(/^[._-]+|[._-]+$/g, '');
        if (isValidUsername(normalized) && !seen.has(normalized)) {
            seen.add(normalized);
            out.push(normalized);
        }
    }
    return out;
}

async function getAvailableSuggestions(name, email, preferredUsername, limit = 4) {
    const base = generateUsernameCandidates(name, email, preferredUsername);
    const result = [];
    if (base.length > 0) {
        const existing = await User.find({ username: { $in: base } }).select('username');
        const takenSet = new Set(existing.map(u => (u.username || '').toLowerCase()));
        for (const c of base) {
            if (!takenSet.has(c)) result.push(c);
            if (result.length >= limit) return result;
        }
    }
    // Add random numeric suffixes if all base candidates are taken
    const root = (String(preferredUsername || name || email || 'user')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '')
        .slice(0, 14)) || 'user';
    let attempts = 0;
    while (result.length < limit && attempts < 12) {
        attempts++;
        const suffix = String(Math.floor(10 + Math.random() * 989));
        const candidate = `${root.length < 3 ? 'user' : root}_${suffix}`.slice(0, 24);
        if (result.includes(candidate)) continue;
        const exists = await User.exists({ username: candidate });
        if (!exists) result.push(candidate);
    }
    return result;
}

const userDataSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true, index: true },
    expensesData: { 
        type: Object, 
        default: () => ({ budget: 0, list: [], lastActiveMonth: '', historyStats: {} }) 
    },
    peopleData: { type: Array, default: [] },
    notesData: { type: Array, default: [] },
    userNoteCategories: { type: Array, default: ['Personal', 'Work', 'Study', 'Ideas'] },
    settings: { type: Object, default: {} }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const UserData = mongoose.model('UserData', userDataSchema);

// --- REST API Endpoints ---

// 1. Health Check
app.get('/api/health', (req, res) => {
    const isDbConnected = mongoose.connection.readyState === 1;
    res.json({
        status: 'ok',
        database: isDbConnected ? 'connected' : 'connecting',
        uptime: process.uptime()
    });
});

// 2. User Registry & Authentication
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find().select('id name username email createdAt').sort({ createdAt: 1 });
        res.json({ success: true, users: users.map(toSafeUser) });
    } catch (err) {
        console.error("Error fetching users:", err);
        res.status(500).json({ success: false, error: "Failed to fetch users" });
    }
});

app.get('/api/users/check', async (req, res) => {
    try {
        const rawUsername = String(req.query.username || '').trim().toLowerCase();
        const rawEmail = String(req.query.email || '').trim().toLowerCase();
        const rawName = String(req.query.name || '').trim();

        let usernameAvailable = null;
        if (rawUsername) {
            if (!isValidUsername(rawUsername)) {
                usernameAvailable = false;
            } else {
                const exists = await User.exists({ username: rawUsername });
                usernameAvailable = !exists;
            }
        }

        let emailAvailable = null;
        if (rawEmail) {
            if (!isValidEmail(rawEmail)) {
                emailAvailable = false;
            } else {
                const exists = await User.exists({ email: rawEmail });
                emailAvailable = !exists;
            }
        }

        const suggestions = await getAvailableSuggestions(rawName, rawEmail, rawUsername, 4);
        res.json({ success: true, usernameAvailable, emailAvailable, suggestions });
    } catch (err) {
        console.error("Error checking availability:", err);
        res.status(500).json({ success: false, error: "Failed to check availability" });
    }
});

app.post('/api/auth/register', async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const username = String(req.body.username || '').trim().toLowerCase();
        const pin = String(req.body.pin || '').trim();
        const confirmPin = String(req.body.confirmPin || '').trim();

        if (!name || name.length < 2) {
            return res.status(400).json({ success: false, field: 'name', error: "Please enter your full name (at least 2 characters)." });
        }
        if (!email || !isValidEmail(email)) {
            return res.status(400).json({ success: false, field: 'email', error: "Please enter a valid email address." });
        }
        if (!username || !isValidUsername(username)) {
            const suggestions = await getAvailableSuggestions(name, email, username, 4);
            return res.status(400).json({ success: false, field: 'username', error: "Username must be 3–24 characters (letters, numbers, ., _, -).", suggestions });
        }
        if (!isValidPin(pin)) {
            return res.status(400).json({ success: false, field: 'pin', error: "PIN must be exactly 4 digits." });
        }
        if (confirmPin && pin !== confirmPin) {
            return res.status(400).json({ success: false, field: 'confirmPin', error: "PIN and Reconfirm PIN do not match." });
        }

        const emailExists = await User.exists({ email });
        if (emailExists) {
            return res.status(409).json({ success: false, field: 'email', error: "This email is already registered." });
        }

        const usernameExists = await User.exists({ username });
        if (usernameExists) {
            const suggestions = await getAvailableSuggestions(name, email, username, 4);
            return res.status(409).json({ success: false, field: 'username', error: "This username is already taken. Try a suggestion below.", suggestions });
        }

        const user = await User.create({
            id: 'u_' + Date.now(),
            name,
            email,
            username,
            pin: hashPin(pin)
        });

        res.status(201).json({ success: true, user: toSafeUser(user) });
    } catch (err) {
        if (err && err.code === 11000) {
            const dupField = err.keyPattern && err.keyPattern.email ? 'email' : 'username';
            return res.status(409).json({
                success: false,
                field: dupField,
                error: dupField === 'email' ? "This email is already registered." : "This username is already taken."
            });
        }
        console.error("Error registering user:", err);
        res.status(500).json({ success: false, error: "Failed to register user" });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const identifier = String(req.body.identifier || '').trim().toLowerCase();
        const pin = String(req.body.pin || '').trim();

        if (!identifier) {
            return res.status(400).json({ success: false, error: "Enter your username or email." });
        }
        if (!isValidPin(pin)) {
            return res.status(400).json({ success: false, error: "Enter your 4-digit PIN." });
        }

        const escaped = identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        let user = await User.findOne({ $or: [{ email: identifier }, { username: identifier }] });
        if (!user) {
            // Backwards compatibility for legacy accounts without username/email
            user = await User.findOne({
                name: new RegExp(`^${escaped}$`, 'i'),
                $or: [{ username: { $exists: false } }, { username: '' }, { username: null }]
            });
        }

        if (!user) {
            return res.status(401).json({ success: false, error: "Account not found. Check your username or email." });
        }

        const { match, needsUpgrade } = verifyPin(pin, user.pin);
        if (!match) {
            return res.status(401).json({ success: false, error: "Incorrect 4-digit PIN." });
        }

        if (needsUpgrade) {
            user.pin = hashPin(pin);
            await user.save();
        }

        res.json({ success: true, user: toSafeUser(user) });
    } catch (err) {
        console.error("Error authenticating user:", err);
        res.status(500).json({ success: false, error: "Failed to authenticate user" });
    }
});

app.post('/api/users', async (req, res) => {
    try {
        const { id, name, pin, email, username } = req.body;
        if (!id || !name || !pin || !isValidPin(pin)) {
            return res.status(400).json({ success: false, error: "id, name, and 4-digit pin are required" });
        }
        const update = { id, name: String(name).trim(), pin: hashPin(pin) };
        if (email) update.email = String(email).trim().toLowerCase();
        if (username) update.username = String(username).trim().toLowerCase();

        const user = await User.findOneAndUpdate(
            { id },
            update,
            { upsert: true, new: true }
        );
        res.json({ success: true, user: toSafeUser(user) });
    } catch (err) {
        console.error("Error saving user:", err);
        res.status(500).json({ success: false, error: "Failed to register user" });
    }
});

// 3. Complete User Financial Data (Expenses, Ledgers, Notes, Settings)
app.get('/api/data/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const data = await UserData.findOne({ userId });
        if (!data) {
            return res.json({
                success: true,
                isNewUser: true,
                expensesData: { budget: 0, list: [], lastActiveMonth: '', historyStats: {} },
                peopleData: [{ id: 'myself', name: 'Myself', transactions: [], interestMode: 'none', isGroup: false }],
                notesData: [],
                userNoteCategories: ['Personal', 'Work', 'Study', 'Ideas'],
                settings: {}
            });
        }
        res.json({
            success: true,
            isNewUser: false,
            expensesData: data.expensesData,
            peopleData: data.peopleData,
            notesData: data.notesData,
            userNoteCategories: data.userNoteCategories,
            settings: data.settings
        });
    } catch (err) {
        console.error("Error loading user data:", err);
        res.status(500).json({ success: false, error: "Failed to load data" });
    }
});

app.post('/api/data/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { expensesData, peopleData, notesData, userNoteCategories, settings } = req.body;

        const updated = await UserData.findOneAndUpdate(
            { userId },
            {
                userId,
                expensesData: expensesData || { budget: 0, list: [], lastActiveMonth: '', historyStats: {} },
                peopleData: peopleData || [],
                notesData: notesData || [],
                userNoteCategories: userNoteCategories || ['Personal', 'Work', 'Study', 'Ideas'],
                settings: settings || {}
            },
            { upsert: true, new: true }
        );

        res.json({ success: true, message: "Data synced with MongoDB", updatedAt: updated.updatedAt });
    } catch (err) {
        console.error("Error saving user data:", err);
        res.status(500).json({ success: false, error: "Failed to save data" });
    }
});

// 4. Reset All Data
app.post('/api/reset', async (req, res) => {
    try {
        await User.deleteMany({});
        await UserData.deleteMany({});
        res.json({ success: true, message: "All database records reset" });
    } catch (err) {
        console.error("Error resetting database:", err);
        res.status(500).json({ success: false, error: "Failed to reset database" });
    }
});

// Fallback SPA routing to index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// --- MongoDB Connection & Server Initialization ---
function maskMongoUri(uri) {
    return String(uri || '').replace(/:\/\/([^:@/]+):([^@/]+)@/, '://$1:***@');
}

function getMongooseConnectOptions(uri) {
    const opts = { serverSelectionTimeoutMS: 8000 };
    // Default to 'fincal' database if the URI has no explicit database name (e.g. ends with '/')
    try {
        const afterScheme = String(uri || '').split('://')[1] || '';
        const pathAndQuery = afterScheme.includes('/') ? afterScheme.slice(afterScheme.indexOf('/') + 1) : '';
        const dbPath = pathAndQuery.split('?')[0].trim();
        if (!dbPath) {
            opts.dbName = process.env.MONGODB_DB_NAME || 'fincal';
        }
    } catch (_) {
        opts.dbName = process.env.MONGODB_DB_NAME || 'fincal';
    }
    return opts;
}

async function connectMongoWithFallback(uri) {
    const opts = getMongooseConnectOptions(uri);
    try {
        await mongoose.connect(uri, opts);
        return;
    } catch (err) {
        const isSrvDnsError = uri.startsWith('mongodb+srv://') &&
            /querySrv|ECONNREFUSED|ESERVFAIL|ETIMEOUT|ENOTFOUND/i.test(String(err && err.message || ''));
        if (!isSrvDnsError) throw err;

        console.log('⚠️ Local DNS refused SRV lookup. Retrying with public DNS (8.8.8.8, 1.1.1.1)...');
        dns.setServers(['8.8.8.8', '1.1.1.1']);
        await mongoose.connect(uri, opts);
    }
}

async function startServer() {
    try {
        console.log(`Connecting to MongoDB at: ${maskMongoUri(MONGODB_URI)}`);
        await connectMongoWithFallback(MONGODB_URI);
        const connectedDb = mongoose.connection.name || 'fincal';
        console.log(`✅ Successfully connected to MongoDB (database: ${connectedDb})!`);

        app.listen(PORT, () => {
            console.log(`\n======================================================`);
            console.log(`🚀 FinCaL Production Server running at:`);
            console.log(`   http://localhost:${PORT}`);
            console.log(`   Frontend and Backend are running simultaneously!`);
            console.log(`======================================================\n`);
        });
    } catch (err) {
        console.error("❌ MongoDB connection error:", err.message);
        console.log("⚠️ Starting server in offline-tolerant mode...");
        app.listen(PORT, () => {
            console.log(`🚀 FinCaL Server running on port ${PORT} (Database pending reconnection)`);
        });
    }
}

// Graceful Shutdown
process.on('SIGINT', async () => {
    await mongoose.connection.close();
    console.log("\nMongoDB connection closed on app termination.");
    process.exit(0);
});

startServer();
