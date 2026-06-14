/**
 * server.js — Serverul principal VitalisAI
 *
 * Pornire:
 *   npm start        →  producție  (node server.js)
 *   npm run dev      →  dezvoltare (nodemon — repornire automată)
 *
 * Acces:  http://localhost:3000
 */

require('dotenv').config();

const express   = require('express');
const path      = require('path');
const bcrypt    = require('bcryptjs');
const jwt       = require('jsonwebtoken');
const cors      = require('cors');
const helmet    = require('helmet');
const rateLimit = require('express-rate-limit');
const sanitizeHtml = require('sanitize-html');
const { body, validationResult } = require('express-validator');
const db        = require('./db');          // pool PostgreSQL
const multer    = require('multer');
const fs        = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

/* JWT_SECRET e obligatoriu — refuzăm pornirea fără el sau cu valoarea implicită */
if (!process.env.JWT_SECRET) {
    console.error('[CONFIG] ✗ JWT_SECRET lipsește din .env');
    process.exit(1);
}
if (process.env.NODE_ENV === 'production' &&
    process.env.JWT_SECRET === 'vitalisai_secret_change_me_in_production') {
    console.error('[CONFIG] ✗ JWT_SECRET este valoarea implicită — schimb-o în producție');
    process.exit(1);
}

/* curăță textul liber de utilizator: elimină orice tag HTML (anti-XSS la sursă).
   conținutul rămâne text brut — escaparea finală se face la afișare în client */
function curataText(val) {
    if (typeof val !== 'string') return val;
    const fara = sanitizeHtml(val, { allowedTags: [], allowedAttributes: {}, disallowedTagsMode: 'discard' });
    // sanitize-html encodează &,<,> în textul rămas — le decodăm înapoi ca stocarea să fie brută
    return fara
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
}

/* ─────────────────────────────────────────────
   MIDDLEWARE GLOBAL
───────────────────────────────────────────── */

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc:     ["'self'"],
                scriptSrc:      ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
                scriptSrcAttr:  ["'unsafe-inline'"],
                styleSrc:       ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
                fontSrc:        ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
                imgSrc:         ["'self'", "data:", "blob:"],
                connectSrc:     ["'self'", "https://cdn.jsdelivr.net"],
            },
        },
    })
);

app.use(cors({
    origin:  process.env.NODE_ENV === 'production' ? 'https://vitalisai.ro' : '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

/* Logger */
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const ora = new Date().toLocaleTimeString('ro-RO');
        console.log(`[${ora}]  ${req.method.padEnd(6)} ${String(res.statusCode).padEnd(4)} ${req.url}  (${Date.now() - start}ms)`);
    });
    next();
});

/* Rate limit pe rutele de autentificare — anti brute-force / credential stuffing */
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,   // 15 minute
    max: 10,                    // max 10 încercări per IP per fereastră
    standardHeaders: true,
    legacyHeaders: false,
    message: { eroare: 'Prea multe încercări. Reîncearcă peste 15 minute.' },
});

/* Rate limit pe ruta de chat AI — protejează bugetul OpenAI de abuz */
const aiLimiter = rateLimit({
    windowMs: 60 * 1000,        // 1 minut
    max: 15,                    // max 15 mesaje per IP / minut
    standardHeaders: true,
    legacyHeaders: false,
    message: { eroare: 'Prea multe mesaje într-un timp scurt. Așteaptă un moment.' },
});

/* Limită zilnică per utilizator (in-memory, se resetează la repornire) */
const AI_DAILY_LIMIT = parseInt(process.env.AI_DAILY_LIMIT, 10) || 40;
const aiUsage = new Map();   // `${userId}:${YYYY-MM-DD}` -> nr. mesaje
const aiDailyKey = (userId) => userId + ':' + new Date().toISOString().split('T')[0];

/* ─────────────────────────────────────────────
   UTILITAR JWT
───────────────────────────────────────────── */

function semneazaToken(utilizator) {
    return jwt.sign(
        { id: utilizator.id, email: utilizator.email, role: utilizator.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
}

function autentificat(req, res, next) {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer '))
        return res.status(401).json({ eroare: 'Token lipsă.' });
    try {
        req.utilizator = jwt.verify(auth.split(' ')[1], process.env.JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ eroare: 'Token invalid sau expirat.' });
    }
}

function esteAdmin(req, res, next) {
    if (req.utilizator.role !== 'ADMIN') {
        if (req.path.startsWith('/api/'))
            return res.status(403).json({ eroare: 'Acces interzis.' });
        return res.status(403).sendFile(PUB('errors/403.html'));
    }
    next();
}

/* ─────────────────────────────────────────────
   FUNCȚIE HELPER — scrie în audit_logs
───────────────────────────────────────────── */

async function logAudit({ userId, action, resource, resourceId, ip, userAgent, details }) {
    try {
        await db.query(
            `INSERT INTO audit_logs
               (user_id, action, resource, resource_id, ip_address, user_agent, details)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [userId || null, action, resource || null, resourceId || null,
             ip || null, userAgent || null, details ? JSON.stringify(details) : null]
        );
    } catch (err) {
        console.error('[AUDIT] Nu s-a putut scrie log:', err.message);
    }
}

/* ─────────────────────────────────────────────
   RUTE HTML
───────────────────────────────────────────── */

const PUB = (f) => path.join(__dirname, 'public', f);

/* ─────────────────────────────────────────────
   GET /api/health  — diagnosticare conexiune DB
───────────────────────────────────────────── */
app.get('/api/health', async (_req, res) => {
    try {
        await db.query('SELECT 1');

        /* Verificăm dacă tabelele principale există */
        const { rows } = await db.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_name IN ('users','physical_profiles','audit_logs')
            ORDER BY table_name
        `);
        const tabeleGasite  = rows.map(r => r.table_name);
        const tabeleAstepta = ['audit_logs', 'physical_profiles', 'users'];
        const lipsesc = tabeleAstepta.filter(t => !tabeleGasite.includes(t));

        res.json({
            status:          lipsesc.length ? 'schema_lipsa' : 'ok',
            db:              'conectat',
            tabele_gasite:   tabeleGasite,
            tabele_lipsa:    lipsesc,
            mesaj:           lipsesc.length
                ? `Schema SQL nu a fost rulată. Lipsesc: ${lipsesc.join(', ')}`
                : 'Totul funcționează corect.',
            timestamp: new Date().toISOString(),
        });
    } catch (err) {
        res.status(503).json({ status: 'eroare', db: 'deconectat', detaliu: err.message });
    }
});

app.get('/',              (_req, res) => res.sendFile(PUB('index.html')));
app.get('/autentificare',             (_req, res) => res.sendFile(PUB('pages/login.html')));
app.get('/inregistrare',          (_req, res) => res.sendFile(PUB('pages/register.html')));
app.get('/panou',         (_req, res) => res.sendFile(PUB('pages/dashboard.html')));
app.get('/profil',           (_req, res) => res.sendFile(PUB('pages/profile.html')));
app.get('/cont',           (_req, res) => res.sendFile(PUB('pages/account.html')));
app.get('/jurnal-alimentar',      (_req, res) => res.sendFile(PUB('pages/food-journal.html')));
app.get('/activitate-fizica', (_req, res) => res.sendFile(PUB('pages/physical-activity.html')));
app.get('/obiective',    (_req, res) => res.sendFile(PUB('pages/goals-progress.html')));
app.get('/forum',             (_req, res) => res.sendFile(PUB('pages/forum.html')));
app.get('/mesaje',              (_req, res) => res.sendFile(PUB('pages/chat.html')));
app.get('/asistent-ai',     (_req, res) => res.sendFile(PUB('pages/ai-assistant.html')));
app.get('/platforma-medicala',  (_req, res) => res.sendFile(PUB('pages/medical-platform.html')));
app.get('/administrare',             (_req, res) => res.sendFile(PUB('pages/admin.html')));
app.get('/403',               (_req, res) => res.status(403).sendFile(PUB('errors/403.html')));

/* ─────────────────────────────────────────────
   POST /api/auth/register
   Înregistrează un utilizator nou în baza de date
───────────────────────────────────────────── */

app.post('/api/auth/register',
    authLimiter,
    [
        body('fullName').trim().customSanitizer(curataText).isLength({ min: 3 }).withMessage('Minim 3 caractere.'),
        body('email').trim().isEmail().normalizeEmail().withMessage('Email invalid.'),
        body('password')
            .isLength({ min: 8 }).withMessage('Minim 8 caractere.')
            .matches(/[A-Z]/).withMessage('Cel puțin o literă mare.')
            .matches(/[0-9]/).withMessage('Cel puțin o cifră.'),
        body('height').optional({ checkFalsy: true }).isFloat({ min: 100, max: 250 }),
        body('weight').optional({ checkFalsy: true }).isFloat({ min: 30,  max: 300  }),
        body('age').optional({ checkFalsy: true }).isInt({ min: 10, max: 120 }),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty())
            return res.status(400).json({ erori: erori.array() });

        const { fullName, email, password, height, weight, age, gender } = req.body;

        try {
            /* Verificăm dacă emailul există deja */
            const existent = await db.query(
                'SELECT id FROM users WHERE email = $1', [email]
            );
            if (existent.rows.length > 0)
                return res.status(409).json({ eroare: 'Există deja un cont cu acest email.' });

            /* Hash parolă */
            const parolaHash = await bcrypt.hash(password, 12);

            /* Inserăm userul */
            const { rows } = await db.query(
                `INSERT INTO users (full_name, email, password_hash)
                 VALUES ($1, $2, $3)
                 RETURNING id, full_name, email, role`,
                [fullName, email, parolaHash]
            );
            const user = rows[0];

            /* Inserăm profilul fizic dacă sunt date opționale */
            if (height || weight || age || gender) {
                await db.query(
                    `INSERT INTO physical_profiles
                       (user_id, height_cm, weight_kg, age, gender)
                     VALUES ($1, $2, $3, $4, $5)`,
                    [user.id,
                     height  || null,
                     weight  || null,
                     age     || null,
                     gender  || null]
                );
            }

            /* Audit */
            await logAudit({
                userId: user.id, action: 'REGISTER', resource: 'users', resourceId: user.id,
                ip: req.ip, userAgent: req.headers['user-agent'],
            });

            const token = semneazaToken(user);
            console.log(`[REGISTER] Utilizator nou: ${email}`);

            res.status(201).json({
                succes: true,
                mesaj:  'Cont creat cu succes.',
                token,
                utilizator: { id: user.id, fullName: user.full_name, email: user.email, role: user.role },
            });

        } catch (err) {
            console.error('[REGISTER] Eroare:', err.message);
            const mesaj = process.env.NODE_ENV === 'development'
                ? err.message
                : 'Eroare internă de server.';
            res.status(500).json({ eroare: mesaj });
        }
    }
);

/* ─────────────────────────────────────────────
   POST /api/auth/login
   Autentifică un utilizator și returnează token JWT
───────────────────────────────────────────── */

app.post('/api/auth/login',
    authLimiter,
    [
        body('identifier').trim().isEmail().withMessage('Email invalid.').normalizeEmail(),
        body('password').notEmpty().withMessage('Câmp obligatoriu.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty())
            return res.status(400).json({ erori: erori.array() });

        const { identifier, password } = req.body;

        try {
            /* Căutăm userul după email */
            const { rows } = await db.query(
                `SELECT id, full_name, email, password_hash, role, is_active
                 FROM users
                 WHERE email = $1`,
                [identifier]
            );

            /* Același mesaj generic pentru user negăsit și parolă greșită
               (nu divulgăm care dintre ele e incorect) */
            if (rows.length === 0)
                return res.status(401).json({ eroare: 'Credențiale incorecte.' });

            const user = rows[0];

            if (!user.is_active)
                return res.status(403).json({ eroare: 'Contul este dezactivat.' });

            /* Comparăm parola cu hash-ul */
            const potrivire = await bcrypt.compare(password, user.password_hash);
            if (!potrivire)
                return res.status(401).json({ eroare: 'Credențiale incorecte.' });

            /* Marcăm ultima autentificare */
            await db.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

            /* Audit */
            await logAudit({
                userId: user.id, action: 'LOGIN', resource: 'auth',
                ip: req.ip, userAgent: req.headers['user-agent'],
            });

            const token = semneazaToken(user);
            console.log(`[LOGIN] ${user.email}`);

            res.json({
                succes: true,
                mesaj:  'Autentificat cu succes.',
                token,
                utilizator: { id: user.id, fullName: user.full_name, email: user.email, role: user.role },
            });

        } catch (err) {
            console.error('[LOGIN] Eroare:', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   GET /api/user/profile  — protejat JWT
───────────────────────────────────────────── */

app.get('/api/user/profile', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT u.id, u.full_name, u.email, u.role, u.created_at,
                    p.height_cm, p.weight_kg, p.age, p.gender,
                    p.activity_level, p.goal
             FROM users u
             LEFT JOIN physical_profiles p ON p.user_id = u.id
             WHERE u.id = $1`,
            [req.utilizator.id]
        );

        if (rows.length === 0)
            return res.status(404).json({ eroare: 'Utilizatorul nu a fost găsit.' });

        res.json({ succes: true, utilizator: rows[0] });

    } catch (err) {
        console.error('[PROFILE GET] Eroare:', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   PUT /api/user/profile  — protejat JWT
───────────────────────────────────────────── */

app.put('/api/user/profile', autentificat,
    [
        body('height').optional({ checkFalsy: true }).isFloat({ min: 100, max: 250 }),
        body('weight').optional({ checkFalsy: true }).isFloat({ min: 30,  max: 300  }),
        body('age').optional({ checkFalsy: true }).isInt({ min: 10, max: 120 }),
        body('goal').optional().isIn(['slabire','mentinere','masa_musculara','sanatate_generala']),
        body('activity_level').optional().isIn(['sedentar','usor_activ','moderat','activ','foarte_activ']),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ erori: erori.array() });

        const { height, weight, age, gender, goal, activity_level } = req.body;
        const uid = req.utilizator.id;

        try {
            /* UPSERT — inserăm sau actualizăm profilul fizic */
            await db.query(
                `INSERT INTO physical_profiles
                   (user_id, height_cm, weight_kg, age, gender, goal, activity_level)
                 VALUES ($1,$2,$3,$4,$5,$6,$7)
                 ON CONFLICT (user_id) DO UPDATE SET
                   height_cm      = EXCLUDED.height_cm,
                   weight_kg      = EXCLUDED.weight_kg,
                   age            = EXCLUDED.age,
                   gender         = EXCLUDED.gender,
                   goal           = EXCLUDED.goal,
                   activity_level = EXCLUDED.activity_level,
                   updated_at     = NOW()`,
                [uid, height||null, weight||null, age||null, gender||null, goal||null, activity_level||null]
            );

            await logAudit({ userId: uid, action: 'UPDATE_PROFILE', resource: 'physical_profiles', ip: req.ip });

            res.json({ succes: true, mesaj: 'Profil actualizat.' });

        } catch (err) {
            console.error('[PROFILE PUT] Eroare:', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   PUT /api/user/account  — schimbă numele
───────────────────────────────────────────── */

app.put('/api/user/account', autentificat,
    [ body('fullName').trim().customSanitizer(curataText).isLength({ min: 3, max: 80 }).withMessage('Numele trebuie să aibă între 3 și 80 de caractere.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const { fullName } = req.body;
        try {
            await db.query(
                `UPDATE users SET full_name = $1 WHERE id = $2`,
                [fullName, req.utilizator.id]
            );
            await logAudit({ userId: req.utilizator.id, action: 'UPDATE_ACCOUNT', resource: 'users', ip: req.ip });
            res.json({ succes: true, mesaj: 'Nume actualizat.' });
        } catch (err) {
            console.error('[ACCOUNT PUT] Eroare:', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   PUT /api/user/password  — schimbă parola
───────────────────────────────────────────── */

app.put('/api/user/password', autentificat,
    [
        body('currentPassword').notEmpty().withMessage('Parola curentă este obligatorie.'),
        body('newPassword')
            .isLength({ min: 8 }).withMessage('Parola nouă trebuie să aibă minim 8 caractere.')
            .matches(/[A-Z]/).withMessage('Parola nouă trebuie să conțină cel puțin o literă mare.')
            .matches(/[0-9]/).withMessage('Parola nouă trebuie să conțină cel puțin o cifră.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const { currentPassword, newPassword } = req.body;
        try {
            const { rows } = await db.query(
                `SELECT password_hash FROM users WHERE id = $1`,
                [req.utilizator.id]
            );
            if (!rows.length) return res.status(404).json({ eroare: 'Utilizatorul nu a fost găsit.' });

            const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
            if (!valid) return res.status(400).json({ eroare: 'Parola curentă este incorectă.' });

            const newHash = await bcrypt.hash(newPassword, 12);
            await db.query(
                `UPDATE users SET password_hash = $1 WHERE id = $2`,
                [newHash, req.utilizator.id]
            );
            await logAudit({ userId: req.utilizator.id, action: 'CHANGE_PASSWORD', resource: 'users', ip: req.ip });
            res.json({ succes: true, mesaj: 'Parola a fost schimbată.' });
        } catch (err) {
            console.error('[PASSWORD PUT] Eroare:', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   GET /api/admin/users  — doar ADMIN
   Returnează toți utilizatorii cu profilul fizic
───────────────────────────────────────────── */

app.get('/api/admin/users', autentificat, esteAdmin, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT
               u.id, u.full_name, u.email, u.role,
               u.is_active, u.is_verified,
               u.created_at, u.last_login_at,
               p.height_cm, p.weight_kg, p.age, p.gender,
               p.activity_level, p.goal, p.bmi
             FROM users u
             LEFT JOIN physical_profiles p ON p.user_id = u.id
             ORDER BY u.created_at DESC`
        );
        res.json({ succes: true, utilizatori: rows });
    } catch (err) {
        console.error('[ADMIN USERS] Eroare:', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   GET /api/admin/stats  — doar ADMIN
   Statistici rapide pentru panoul de admin
───────────────────────────────────────────── */

app.get('/api/admin/stats', autentificat, esteAdmin, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT
               COUNT(*)                                          AS total,
               COUNT(*) FILTER (WHERE is_active)                AS activi,
               COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '1 day')  AS noi_azi,
               COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') AS noi_saptamana
             FROM users`
        );
        res.json({ succes: true, statistici: rows[0] });
    } catch (err) {
        console.error('[ADMIN STATS] Eroare:', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   PUT /api/admin/users/:id/toggle-active  — doar ADMIN
   Activează / dezactivează un cont
───────────────────────────────────────────── */

app.put('/api/admin/users/:id/toggle-active', autentificat, esteAdmin, async (req, res) => {
    const targetId = parseInt(req.params.id, 10);
    if (isNaN(targetId))
        return res.status(400).json({ eroare: 'ID invalid.' });

    /* Adminul nu se poate dezactiva singur */
    if (targetId === req.utilizator.id)
        return res.status(400).json({ eroare: 'Nu îți poți modifica propriul cont.' });

    try {
        const { rows } = await db.query(
            `UPDATE users SET is_active = NOT is_active
             WHERE id = $1
             RETURNING id, full_name, is_active`,
            [targetId]
        );
        if (rows.length === 0)
            return res.status(404).json({ eroare: 'Utilizatorul nu a fost găsit.' });

        await logAudit({
            userId: req.utilizator.id,
            action: rows[0].is_active ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
            resource: 'users', resourceId: targetId,
            ip: req.ip,
        });

        res.json({ succes: true, utilizator: rows[0] });
    } catch (err) {
        console.error('[ADMIN TOGGLE] Eroare:', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   FOOD JOURNAL — GET /api/food-journal
   Returnează intrările zilei + totaluri + obiective
───────────────────────────────────────────── */

app.get('/api/food-journal', autentificat, async (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const uid  = req.utilizator.id;

    // Validare simplă format dată
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
        return res.status(400).json({ eroare: 'Format dată invalid. Folosiți YYYY-MM-DD.' });

    try {
        const { rows: entries } = await db.query(
            `SELECT id, meal_type, food_name, quantity, unit,
                    calories, protein_g, carbs_g, fat_g, created_at
             FROM food_entries
             WHERE user_id = $1 AND entry_date = $2
             ORDER BY created_at ASC`,
            [uid, date]
        );

        const { rows: profile } = await db.query(
            `SELECT weight_kg, height_cm, age, gender, activity_level, goal
             FROM physical_profiles WHERE user_id = $1`,
            [uid]
        );

        /* Calculăm obiectivul caloric zilnic (Mifflin-St Jeor + TDEE) */
        let goal = { calories: 2000, protein: 120, carbs: 250, fat: 67 };
        if (profile.length > 0) {
            const p = profile[0];
            if (p.weight_kg && p.height_cm && p.age && p.gender) {
                const bmr = p.gender === 'masculin'
                    ? 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age + 5
                    : 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age - 161;

                const factorActivitate = { sedentar:1.2, usor_activ:1.375, moderat:1.55, activ:1.725, foarte_activ:1.9 };
                const tdee = bmr * (factorActivitate[p.activity_level] || 1.2);

                const ajustObiectiv = { slabire:-500, mentinere:0, masa_musculara:300, sanatate_generala:0 };
                const targetCal = Math.max(1200, Math.round(tdee + (ajustObiectiv[p.goal] || 0)));

                goal = {
                    calories: targetCal,
                    protein:  Math.round(targetCal * 0.25 / 4),
                    carbs:    Math.round(targetCal * 0.50 / 4),
                    fat:      Math.round(targetCal * 0.25 / 9),
                };
            }
        }

        const totals = entries.reduce((acc, e) => ({
            calories: acc.calories + (parseFloat(e.calories) || 0),
            protein:  acc.protein  + (parseFloat(e.protein_g) || 0),
            carbs:    acc.carbs    + (parseFloat(e.carbs_g)   || 0),
            fat:      acc.fat      + (parseFloat(e.fat_g)     || 0),
        }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

        res.json({ succes: true, entries, goal, totals, date });
    } catch (err) {
        console.error('[FOOD-JOURNAL GET]', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   FOOD JOURNAL — POST /api/food-journal
   Adaugă o intrare nouă
───────────────────────────────────────────── */

app.post('/api/food-journal', autentificat,
    [
        body('meal_type').isIn(['mic_dejun','pranz','cina','gustare']).withMessage('Tip de masă invalid.'),
        body('food_name').trim().customSanitizer(curataText).isLength({ min: 1, max: 200 }).withMessage('Numele alimentului este obligatoriu.'),
        body('calories').optional({ checkFalsy:true }).isFloat({ min:0, max:10000 }),
        body('protein_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('carbs_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('fat_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('quantity').optional({ checkFalsy:true }).isFloat({ min:0, max:9999 }),
        body('date').optional().isISO8601(),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const { meal_type, food_name, quantity, unit, calories, protein_g, carbs_g, fat_g, date } = req.body;
        const entryDate = date || new Date().toISOString().split('T')[0];

        try {
            const { rows } = await db.query(
                `INSERT INTO food_entries
                   (user_id, entry_date, meal_type, food_name, quantity, unit, calories, protein_g, carbs_g, fat_g)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
                 RETURNING *`,
                [req.utilizator.id, entryDate, meal_type, food_name,
                 quantity||null, unit||null,
                 calories||null, protein_g||null, carbs_g||null, fat_g||null]
            );
            res.status(201).json({ succes: true, entry: rows[0] });
        } catch (err) {
            console.error('[FOOD-JOURNAL POST]', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   FOOD JOURNAL — PUT /api/food-journal/:id
   Editează o intrare existentă
───────────────────────────────────────────── */

app.put('/api/food-journal/:id', autentificat,
    [
        body('meal_type').optional().isIn(['mic_dejun','pranz','cina','gustare']),
        body('food_name').optional().trim().customSanitizer(curataText).isLength({ min:1, max:200 }),
        body('calories').optional({ checkFalsy:true }).isFloat({ min:0, max:10000 }),
        body('protein_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('carbs_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('fat_g').optional({ checkFalsy:true }).isFloat({ min:0, max:1000 }),
        body('quantity').optional({ checkFalsy:true }).isFloat({ min:0, max:9999 }),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const entryId = parseInt(req.params.id, 10);
        if (isNaN(entryId)) return res.status(400).json({ eroare: 'ID invalid.' });

        const { meal_type, food_name, quantity, unit, calories, protein_g, carbs_g, fat_g } = req.body;

        try {
            const { rows } = await db.query(
                `UPDATE food_entries SET
                   meal_type  = COALESCE($1, meal_type),
                   food_name  = COALESCE($2, food_name),
                   quantity   = COALESCE($3, quantity),
                   unit       = COALESCE($4, unit),
                   calories   = COALESCE($5, calories),
                   protein_g  = COALESCE($6, protein_g),
                   carbs_g    = COALESCE($7, carbs_g),
                   fat_g      = COALESCE($8, fat_g)
                 WHERE id = $9 AND user_id = $10
                 RETURNING *`,
                [meal_type||null, food_name||null, quantity||null, unit||null,
                 calories||null, protein_g||null, carbs_g||null, fat_g||null,
                 entryId, req.utilizator.id]
            );
            if (!rows.length) return res.status(404).json({ eroare: 'Înregistrarea nu a fost găsită.' });
            res.json({ succes: true, entry: rows[0] });
        } catch (err) {
            console.error('[FOOD-JOURNAL PUT]', err.message);
            res.status(500).json({ eroare: 'Eroare internă de server.' });
        }
    }
);

/* ─────────────────────────────────────────────
   FOOD JOURNAL — DELETE /api/food-journal/:id
───────────────────────────────────────────── */

app.delete('/api/food-journal/:id', autentificat, async (req, res) => {
    const entryId = parseInt(req.params.id, 10);
    if (isNaN(entryId)) return res.status(400).json({ eroare: 'ID invalid.' });

    try {
        const { rowCount } = await db.query(
            `DELETE FROM food_entries WHERE id = $1 AND user_id = $2`,
            [entryId, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Înregistrarea nu a fost găsită.' });
        res.json({ succes: true });
    } catch (err) {
        console.error('[FOOD-JOURNAL DELETE]', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   FOOD JOURNAL — GET /api/food-journal/stats
   Returnează statistici zilnice pe ultimele N zile
───────────────────────────────────────────── */
app.get('/api/food-journal/stats', autentificat, async (req, res) => {
    const days = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 90);
    try {
        // calculăm obiectivul caloric (același calcul ca în GET /api/food-journal)
        const profRes = await db.query(
            `SELECT weight_kg, height_cm, age, gender, activity_level, goal
             FROM physical_profiles
             WHERE user_id = $1`, [req.utilizator.id]
        );
        let calGoal = 2000;
        if (profRes.rows.length) {
            const p = profRes.rows[0];
            if (p.weight_kg && p.height_cm && p.age && p.gender) {
                const bmr = p.gender === 'masculin'
                    ? 10*p.weight_kg + 6.25*p.height_cm - 5*p.age + 5
                    : 10*p.weight_kg + 6.25*p.height_cm - 5*p.age - 161;
                const factorActivitate = { sedentar:1.2, usor_activ:1.375, moderat:1.55, activ:1.725, foarte_activ:1.9 };
                const tdee = bmr * (factorActivitate[p.activity_level] || 1.2);
                const ajustObiectiv = { slabire:-500, mentinere:0, masa_musculara:300, sanatate_generala:0 };
                calGoal = Math.max(1200, Math.round(tdee + (ajustObiectiv[p.goal] || 0)));
            }
        }

        // totale calorii per zi pe ultimele N zile
        const { rows } = await db.query(`
            SELECT entry_date::text AS date,
                   COALESCE(SUM(calories), 0)::numeric AS total_calories,
                   COUNT(*) AS entries_count
            FROM food_entries
            WHERE user_id = $1
              AND entry_date >= CURRENT_DATE - ($2::int * INTERVAL '1 day')
              AND entry_date <= CURRENT_DATE
            GROUP BY entry_date
            ORDER BY entry_date ASC
        `, [req.utilizator.id, days - 1]);

        // construiește array cu toate zilele (chiar și cele fără înregistrări)
        const statsMap = {};
        rows.forEach(r => { statsMap[r.date] = { calories: parseFloat(r.total_calories), entries: parseInt(r.entries_count) }; });

        const result = [];
        for (let i = days - 1; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const iso = d.toISOString().split('T')[0];
            const data = statsMap[iso] || { calories: 0, entries: 0 };
            result.push({
                date:     iso,
                calories: data.calories,
                entries:  data.entries,
                goal:     calGoal,
                met_goal: data.entries > 0 && data.calories >= calGoal * 0.85 && data.calories <= calGoal * 1.15,
                logged:   data.entries > 0
            });
        }

        res.json({ succes: true, goal: calGoal, zile: result });
    } catch (err) {
        console.error('[FOOD-JOURNAL STATS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă de server.' });
    }
});

/* ─────────────────────────────────────────────
   FORUM — upload fișiere
───────────────────────────────────────────── */

const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads', 'forum');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const forumStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
        const ext  = path.extname(file.originalname).toLowerCase();
        const name = Date.now() + '-' + Math.random().toString(36).slice(2) + ext;
        cb(null, name);
    }
});
const ALLOWED_TYPES = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|mp4|mov/;
const forumUpload = multer({
    storage: forumStorage,
    limits: { fileSize: 10 * 1024 * 1024, files: 5 }, // 10MB per fișier, max 5
    fileFilter: (_req, file, cb) => {
        const ext  = path.extname(file.originalname).toLowerCase().slice(1);
        const mime = file.mimetype;
        // extensia ȘI tipul mime trebuie să fie permise, ca să nu se poată păcăli filtrul
        if (ALLOWED_TYPES.test(ext) && ALLOWED_TYPES.test(mime)) return cb(null, true);
        cb(new Error('Tip de fișier nepermis.'));
    }
});

// POST /api/forum/upload — încarcă fișiere atașate la postare
app.post('/api/forum/upload', autentificat, (req, res) => {
    forumUpload.array('files', 5)(req, res, (err) => {
        if (err) return res.status(400).json({ eroare: err.message });
        if (!req.files || !req.files.length) return res.status(400).json({ eroare: 'Niciun fișier primit.' });
        const rezultat = req.files.map(f => ({
            url:      '/uploads/forum/' + f.filename,
            name:     f.originalname,
            size:     f.size,
            type:     f.mimetype,
            isImage:  f.mimetype.startsWith('image/')
        }));
        res.json({ succes: true, fisiere: rezultat });
    });
});

/* ─────────────────────────────────────────────
   FORUM — categorii, postări, comentarii, like-uri
───────────────────────────────────────────── */

// GET /api/forum/categories — lista categoriilor
app.get('/api/forum/categories', autentificat, async (_req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT id, slug, name, description, color, icon FROM forum_categories ORDER BY name`
        );
        res.json({ succes: true, categorii: rows });
    } catch (err) {
        console.error('[FORUM CAT]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// GET /api/forum/posts — feed postări (cu paginare)
app.get('/api/forum/posts', autentificat, async (req, res) => {
    const limit  = Math.min(parseInt(req.query.limit  || 20, 10), 50);
    const offset = Math.max(parseInt(req.query.offset || 0,  10), 0);
    const catId  = req.query.category ? parseInt(req.query.category, 10) : null;
    const q      = req.query.q ? req.query.q.trim() : null;

    try {
        const params = [req.utilizator.id, limit, offset];
        let whereClauses = [`fp.status = 'ACTIV'`];
        if (catId) { params.push(catId); whereClauses.push(`fp.category_id = $${params.length}`); }
        if (q)     { params.push(q);     whereClauses.push(`to_tsvector('romanian', fp.title || ' ' || fp.content) @@ plainto_tsquery('romanian', $${params.length})`); }

        const where = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';
        const { rows } = await db.query(`
            SELECT fp.id, fp.title, fp.content, fp.created_at, fp.likes_count, fp.comments_count,
                   fp.category_id, fc.name AS category_name, fc.color AS category_color,
                   u.id AS author_id, u.full_name AS author_name,
                   fp.is_anonymous, fp.attachments,
                   EXISTS(SELECT 1 FROM forum_likes fl WHERE fl.post_id = fp.id AND fl.user_id = $1) AS liked_by_me
            FROM forum_posts fp
            LEFT JOIN forum_categories fc ON fc.id = fp.category_id
            LEFT JOIN users u ON u.id = fp.user_id
            ${where}
            ORDER BY fp.created_at DESC
            LIMIT $2 OFFSET $3
        `, params);
        res.json({ succes: true, postari: rows });
    } catch (err) {
        console.error('[FORUM POSTS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// POST /api/forum/posts — crează postare nouă
app.post('/api/forum/posts',
    autentificat,
    [
        body('title').trim().customSanitizer(curataText).isLength({ min: 3, max: 300 }).withMessage('Titlu invalid.'),
        body('content').trim().customSanitizer(curataText).isLength({ min: 5, max: 5000 }).withMessage('Conținut prea scurt sau prea lung.'),
        body('category_id').optional({ nullable: true }).isInt().withMessage('Categorie invalidă.'),
        body('is_anonymous').optional().isBoolean(),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const { title, content, category_id, is_anonymous } = req.body;
        try {
            const attachments = Array.isArray(req.body.attachments) ? req.body.attachments : (req.body.attachments ? JSON.parse(req.body.attachments) : []);
        const { rows } = await db.query(`
                INSERT INTO forum_posts (user_id, category_id, title, content, is_anonymous, attachments)
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING id, title, content, created_at, likes_count, comments_count, category_id, is_anonymous, attachments
            `, [req.utilizator.id, category_id || null, title, content, !!is_anonymous, JSON.stringify(attachments)]);

            const post = rows[0];
            // întoarce și datele autorului (null dacă anonim)
            post.author_id   = is_anonymous ? null : req.utilizator.id;
            post.author_name = is_anonymous ? 'Anonim' : (await db.query('SELECT full_name FROM users WHERE id=$1', [req.utilizator.id])).rows[0]?.full_name;
            post.liked_by_me = false;

            await logAudit({ userId: req.utilizator.id, action: 'FORUM_POST_CREATE', resource: 'forum_posts', resourceId: post.id, ip: req.ip });
            res.status(201).json({ succes: true, postare: post });
        } catch (err) {
            console.error('[FORUM POST CREATE]', err.message);
            res.status(500).json({ eroare: 'Eroare internă.' });
        }
    }
);

// DELETE /api/forum/posts/:id — șterge postare proprie
app.delete('/api/forum/posts/:id', autentificat, async (req, res) => {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rows } = await db.query('SELECT user_id FROM forum_posts WHERE id=$1', [postId]);
        if (!rows.length) return res.status(404).json({ eroare: 'Postarea nu există.' });
        const poateModera = req.utilizator.role === 'ADMIN' || req.utilizator.role === 'MODERATOR';
        if (rows[0].user_id !== req.utilizator.id && !poateModera)
            return res.status(403).json({ eroare: 'Acces interzis.' });

        await db.query(`UPDATE forum_posts SET status='STERS' WHERE id=$1`, [postId]);
        await logAudit({ userId: req.utilizator.id, action: 'FORUM_POST_DELETE', resource: 'forum_posts', resourceId: postId, ip: req.ip });
        res.json({ succes: true });
    } catch (err) {
        console.error('[FORUM POST DELETE]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// GET /api/forum/posts/:id/comments — comentariile unei postări
app.get('/api/forum/posts/:id/comments', autentificat, async (req, res) => {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rows } = await db.query(`
            SELECT fc.id, fc.content, fc.created_at, fc.is_anonymous,
                   u.id AS author_id, u.full_name AS author_name
            FROM forum_comments fc
            LEFT JOIN users u ON u.id = fc.user_id
            WHERE fc.post_id = $1 AND fc.status = 'ACTIV'
            ORDER BY fc.created_at ASC
        `, [postId]);
        res.json({ succes: true, comentarii: rows });
    } catch (err) {
        console.error('[FORUM COMMENTS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// POST /api/forum/posts/:id/comments — adaugă comentariu
app.post('/api/forum/posts/:id/comments',
    autentificat,
    [ body('content').trim().customSanitizer(curataText).isLength({ min: 1, max: 1000 }).withMessage('Comentariul este prea scurt sau prea lung.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });

        const postId = parseInt(req.params.id, 10);
        if (isNaN(postId)) return res.status(400).json({ eroare: 'ID invalid.' });

        const { content, is_anonymous } = req.body;
        try {
            // verifică postarea există
            const post = await db.query('SELECT id, user_id FROM forum_posts WHERE id=$1 AND status=\'ACTIV\'', [postId]);
            if (!post.rows.length) return res.status(404).json({ eroare: 'Postarea nu există.' });

            const { rows } = await db.query(`
                INSERT INTO forum_comments (post_id, user_id, content, is_anonymous)
                VALUES ($1, $2, $3, $4)
                RETURNING id, content, created_at, is_anonymous
            `, [postId, req.utilizator.id, content, !!is_anonymous]);

            // actualizează contorul
            await db.query('UPDATE forum_posts SET comments_count = comments_count + 1 WHERE id=$1', [postId]);

            const comentariu = rows[0];
            comentariu.author_id   = is_anonymous ? null : req.utilizator.id;
            comentariu.author_name = is_anonymous ? 'Anonim' : (await db.query('SELECT full_name FROM users WHERE id=$1', [req.utilizator.id])).rows[0]?.full_name;

            res.status(201).json({ succes: true, comentariu });
        } catch (err) {
            console.error('[FORUM COMMENT CREATE]', err.message);
            res.status(500).json({ eroare: 'Eroare internă.' });
        }
    }
);

// POST /api/forum/posts/:id/like — toggle like pe postare
app.post('/api/forum/posts/:id/like', autentificat, async (req, res) => {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const existing = await db.query(
            'SELECT id FROM forum_likes WHERE user_id=$1 AND post_id=$2',
            [req.utilizator.id, postId]
        );
        let liked;
        if (existing.rows.length) {
            await db.query('DELETE FROM forum_likes WHERE user_id=$1 AND post_id=$2', [req.utilizator.id, postId]);
            await db.query('UPDATE forum_posts SET likes_count = GREATEST(0, likes_count - 1) WHERE id=$1', [postId]);
            liked = false;
        } else {
            await db.query('INSERT INTO forum_likes (user_id, post_id) VALUES ($1,$2)', [req.utilizator.id, postId]);
            await db.query('UPDATE forum_posts SET likes_count = likes_count + 1 WHERE id=$1', [postId]);
            liked = true;
        }
        const { rows } = await db.query('SELECT likes_count FROM forum_posts WHERE id=$1', [postId]);
        res.json({ succes: true, liked, likes_count: rows[0]?.likes_count ?? 0 });
    } catch (err) {
        console.error('[FORUM LIKE]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

/* ─────────────────────────────────────────────
   CHAT — conversații private și grupuri
───────────────────────────────────────────── */

// GET /api/chat/users — lista utilizatorilor pentru DM nou
app.get('/api/chat/users', autentificat, async (req, res) => {
    const q = req.query.q ? req.query.q.trim() : '';
    try {
        const params = [req.utilizator.id];
        let where = 'WHERE u.id != $1 AND u.is_active = true';
        if (q) { params.push('%' + q + '%'); where += ` AND u.full_name ILIKE $${params.length}`; }
        const { rows } = await db.query(
            `SELECT id, full_name, email FROM users ${where} ORDER BY full_name LIMIT 20`, params
        );
        res.json({ succes: true, utilizatori: rows });
    } catch (err) {
        console.error('[CHAT USERS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// GET /api/chat/conversations — toate conversațiile mele
app.get('/api/chat/conversations', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(`
            SELECT c.id, c.type, c.name, c.avatar, c.created_at,
                   cm.last_read_at,
                   (SELECT content FROM messages m WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
                    ORDER BY m.created_at DESC LIMIT 1) AS last_message,
                   (SELECT u2.full_name FROM messages m2
                    JOIN users u2 ON u2.id = m2.user_id
                    WHERE m2.conversation_id = c.id AND m2.deleted_at IS NULL
                    ORDER BY m2.created_at DESC LIMIT 1) AS last_sender,
                   (SELECT m3.created_at FROM messages m3 WHERE m3.conversation_id = c.id AND m3.deleted_at IS NULL
                    ORDER BY m3.created_at DESC LIMIT 1) AS last_at,
                   (SELECT COUNT(*) FROM messages mu WHERE mu.conversation_id = c.id
                    AND mu.created_at > cm.last_read_at AND mu.user_id != $1
                    AND mu.deleted_at IS NULL) AS unread_count,
                   CASE WHEN c.type = 'direct' THEN (
                       SELECT u3.full_name FROM conversation_members cm3
                       JOIN users u3 ON u3.id = cm3.user_id
                       WHERE cm3.conversation_id = c.id AND cm3.user_id != $1 LIMIT 1
                   ) END AS other_name,
                   CASE WHEN c.type = 'direct' THEN (
                       SELECT cm4.user_id FROM conversation_members cm4
                       WHERE cm4.conversation_id = c.id AND cm4.user_id != $1 LIMIT 1
                   ) END AS other_id
            FROM conversations c
            JOIN conversation_members cm ON cm.conversation_id = c.id AND cm.user_id = $1
            ORDER BY last_at DESC NULLS LAST, c.created_at DESC
        `, [req.utilizator.id]);
        res.json({ succes: true, conversatii: rows });
    } catch (err) {
        console.error('[CHAT CONVS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// POST /api/chat/conversations/direct — pornește sau returnează DM cu un user
app.post('/api/chat/conversations/direct', autentificat, async (req, res) => {
    const otherId = parseInt(req.body.user_id, 10);
    if (isNaN(otherId) || otherId === req.utilizator.id)
        return res.status(400).json({ eroare: 'User invalid.' });
    try {
        // caută conversație directă existentă între cei doi
        const existing = await db.query(`
            SELECT c.id FROM conversations c
            JOIN conversation_members cm1 ON cm1.conversation_id = c.id AND cm1.user_id = $1
            JOIN conversation_members cm2 ON cm2.conversation_id = c.id AND cm2.user_id = $2
            WHERE c.type = 'direct' LIMIT 1
        `, [req.utilizator.id, otherId]);
        if (existing.rows.length) return res.json({ succes: true, conversation_id: existing.rows[0].id });

        const { rows } = await db.query(
            `INSERT INTO conversations (type, created_by) VALUES ('direct', $1) RETURNING id`,
            [req.utilizator.id]
        );
        const convId = rows[0].id;
        await db.query(`INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1,$2),($1,$3)`,
            [convId, req.utilizator.id, otherId]);
        res.json({ succes: true, conversation_id: convId });
    } catch (err) {
        console.error('[CHAT DIRECT]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// POST /api/chat/conversations/group — crează grup de chat
app.post('/api/chat/conversations/group', autentificat,
    [ body('name').trim().customSanitizer(curataText).isLength({ min: 2, max: 100 }).withMessage('Numele grupului e obligatoriu.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { name, avatar, member_ids } = req.body;
        const members = Array.isArray(member_ids) ? member_ids.map(Number).filter(Boolean) : [];
        try {
            const { rows } = await db.query(
                `INSERT INTO conversations (type, name, avatar, created_by) VALUES ('group',$1,$2,$3) RETURNING id`,
                [name, avatar || '👥', req.utilizator.id]
            );
            const convId = rows[0].id;
            const allMembers = [...new Set([req.utilizator.id, ...members])];
            const vals = allMembers.map((uid, i) =>
                `($1, $${i+2}, '${uid === req.utilizator.id ? 'admin' : 'member'}')`
            ).join(',');
            await db.query(`INSERT INTO conversation_members (conversation_id, user_id, role) VALUES ${vals}`,
                [convId, ...allMembers]);
            res.json({ succes: true, conversation_id: convId });
        } catch (err) {
            console.error('[CHAT GROUP CREATE]', err.message);
            res.status(500).json({ eroare: 'Eroare internă.' });
        }
    }
);

// GET /api/chat/conversations/:id/messages — mesajele unei conversații
app.get('/api/chat/conversations/:id/messages', autentificat, async (req, res) => {
    const convId = parseInt(req.params.id, 10);
    if (isNaN(convId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        // verifică membership
        const mem = await db.query(
            'SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2',
            [convId, req.utilizator.id]
        );
        if (!mem.rows.length) return res.status(403).json({ eroare: 'Acces interzis.' });

        const { rows } = await db.query(`
            SELECT m.id, m.content, m.created_at, m.attachment_url, m.attachment_name, m.attachment_type,
                   m.deleted_at, u.id AS user_id, u.full_name
            FROM messages m JOIN users u ON u.id = m.user_id
            WHERE m.conversation_id = $1
            ORDER BY m.created_at ASC
            LIMIT 100
        `, [convId]);

        // marchează ca citit
        await db.query(
            'UPDATE conversation_members SET last_read_at=NOW() WHERE conversation_id=$1 AND user_id=$2',
            [convId, req.utilizator.id]
        );
        res.json({ succes: true, mesaje: rows });
    } catch (err) {
        console.error('[CHAT MESSAGES]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// POST /api/chat/conversations/:id/messages — trimite mesaj
app.post('/api/chat/conversations/:id/messages', autentificat,
    [ body('content').trim().customSanitizer(curataText).isLength({ min: 1, max: 2000 }).withMessage('Mesaj gol sau prea lung.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const convId = parseInt(req.params.id, 10);
        if (isNaN(convId)) return res.status(400).json({ eroare: 'ID invalid.' });
        try {
            const mem = await db.query(
                'SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2',
                [convId, req.utilizator.id]
            );
            if (!mem.rows.length) return res.status(403).json({ eroare: 'Acces interzis.' });

            const { content, attachment_url, attachment_name, attachment_type } = req.body;
            const { rows } = await db.query(`
                INSERT INTO messages (conversation_id, user_id, content, attachment_url, attachment_name, attachment_type)
                VALUES ($1,$2,$3,$4,$5,$6)
                RETURNING id, content, created_at, attachment_url, attachment_name, attachment_type, user_id
            `, [convId, req.utilizator.id, content, attachment_url||null, attachment_name||null, attachment_type||null]);

            await db.query(
                'UPDATE conversation_members SET last_read_at=NOW() WHERE conversation_id=$1 AND user_id=$2',
                [convId, req.utilizator.id]
            );
            const msg = rows[0];
            msg.full_name = (await db.query('SELECT full_name FROM users WHERE id=$1', [req.utilizator.id])).rows[0]?.full_name;
            res.status(201).json({ succes: true, mesaj: msg });
        } catch (err) {
            console.error('[CHAT SEND]', err.message);
            res.status(500).json({ eroare: 'Eroare internă.' });
        }
    }
);

// GET /api/chat/conversations/:id/members — membrii conversației
app.get('/api/chat/conversations/:id/members', autentificat, async (req, res) => {
    const convId = parseInt(req.params.id, 10);
    if (isNaN(convId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const mem = await db.query(
            'SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2',
            [convId, req.utilizator.id]
        );
        if (!mem.rows.length) return res.status(403).json({ eroare: 'Acces interzis.' });
        const { rows } = await db.query(`
            SELECT u.id, u.full_name, cm.role, cm.joined_at
            FROM conversation_members cm JOIN users u ON u.id = cm.user_id
            WHERE cm.conversation_id = $1 ORDER BY cm.role DESC, u.full_name
        `, [convId]);
        res.json({ succes: true, membri: rows });
    } catch (err) {
        console.error('[CHAT MEMBERS]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

// DELETE /api/chat/conversations/:id — părăsește/șterge conversația
app.delete('/api/chat/conversations/:id', autentificat, async (req, res) => {
    const convId = parseInt(req.params.id, 10);
    if (isNaN(convId)) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        await db.query(
            'DELETE FROM conversation_members WHERE conversation_id=$1 AND user_id=$2',
            [convId, req.utilizator.id]
        );
        // dacă nu mai are membri, șterge conversația
        const { rows } = await db.query(
            'SELECT COUNT(*) FROM conversation_members WHERE conversation_id=$1', [convId]
        );
        if (parseInt(rows[0].count) === 0)
            await db.query('DELETE FROM conversations WHERE id=$1', [convId]);
        res.json({ succes: true });
    } catch (err) {
        console.error('[CHAT LEAVE]', err.message);
        res.status(500).json({ eroare: 'Eroare internă.' });
    }
});

/* ─────────────────────────────────────────────
   POST /api/ai/chat — asistent AI (OpenAI Chat Completions)
   Cade elegant pe motorul local din frontend dacă nu există cheie.
───────────────────────────────────────────── */

const AI_SYSTEM_PROMPT = `Ești asistentul AI al platformei VitalisAI, specializat în nutriție, fitness și un stil de viață sănătos. Răspunzi mereu în limba română, clar și concis, cu sfaturi practice și acționabile. Folosești datele de profil ale utilizatorului (vârstă, sex, greutate, înălțime, obiectiv, nivel de activitate) când sunt disponibile, pentru a personaliza răspunsul. Poți estima necesarul caloric (Mifflin-St Jeor), macronutrienții, planuri de mese și antrenamente. NU oferi diagnostice medicale și recomanzi consultarea unui medic sau nutriționist pentru probleme de sănătate. Rămâi la subiect: sănătate, nutriție și mișcare.`;

app.post('/api/ai/chat', autentificat, aiLimiter,
    [ body('message').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('Mesaj invalid.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ erori: erori.array() });

        const apiKey = process.env.OPENAI_API_KEY;
        if (!apiKey) return res.status(503).json({ eroare: 'Asistentul AI nu este configurat.', fallback: true });

        /* limită zilnică per utilizator */
        const key  = aiDailyKey(req.utilizator.id);
        const used = aiUsage.get(key) || 0;
        if (used >= AI_DAILY_LIMIT)
            return res.status(429).json({ eroare: `Ai atins limita zilnică de ${AI_DAILY_LIMIT} mesaje AI. Revino mâine.`, remaining: 0 });

        const { message, history, profile } = req.body;

        /* context profil (opțional) */
        let ctx = '';
        if (profile && typeof profile === 'object') {
            const p = profile;
            ctx = `\n\nProfil utilizator: ${p.age || '?'} ani, ${p.sex || '?'}, ${p.weight || '?'} kg, ${p.height || '?'} cm, obiectiv: ${p.goal || '?'}, activitate: ${p.activity || '?'}${p.restrictii ? ', restricții: ' + p.restrictii : ''}.`;
        }

        /* system + istoric recent + mesaj nou */
        const messages = [{ role: 'system', content: AI_SYSTEM_PROMPT + ctx }];
        if (Array.isArray(history)) {
            history.slice(-12).forEach(m => {
                if (m && (m.role === 'user' || m.role === 'ai') && typeof m.text === 'string')
                    messages.push({ role: m.role === 'ai' ? 'assistant' : 'user', content: String(m.text).slice(0, 2000) });
            });
        }
        messages.push({ role: 'user', content: message });

        try {
            const ctrl  = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 30000);
            const r = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
                body: JSON.stringify({
                    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
                    messages, temperature: 0.6, max_tokens: 600, user: String(req.utilizator.id),
                }),
                signal: ctrl.signal,
            });
            clearTimeout(timer);

            if (!r.ok) {
                const errTxt = await r.text().catch(() => '');
                console.error('[AI] OpenAI', r.status, errTxt.slice(0, 300));
                if (r.status === 401) return res.status(502).json({ eroare: 'Cheie OpenAI invalidă.' });
                if (r.status === 429) return res.status(502).json({ eroare: 'Serviciul AI este aglomerat. Încearcă din nou.' });
                return res.status(502).json({ eroare: 'Asistentul AI este momentan indisponibil.' });
            }

            const data  = await r.json();
            const reply = data.choices?.[0]?.message?.content?.trim();
            if (!reply) return res.status(502).json({ eroare: 'Răspuns gol de la AI.' });

            aiUsage.set(key, used + 1);
            logAudit({
                userId: req.utilizator.id, action: 'ai_chat', resource: 'ai_consultations',
                ip: req.ip, userAgent: req.headers['user-agent'],
                details: { model: process.env.OPENAI_MODEL || 'gpt-4o-mini', tokens: data.usage?.total_tokens || null },
            });

            res.json({ succes: true, reply, remaining: AI_DAILY_LIMIT - (used + 1) });
        } catch (err) {
            console.error('[AI CHAT]', err.message);
            res.status(502).json({ eroare: 'Nu am putut contacta asistentul AI.' });
        }
    }
);

/* ─────────────────────────────────────────────
   ACTIVITATE FIZICĂ
───────────────────────────────────────────── */

app.get('/api/activity', autentificat, async (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    try {
        const { rows } = await db.query(
            `SELECT id, log_date::text AS log_date, steps, active_min, calories_out, exercise_type, distance_km, logged_at
             FROM activity_logs
             WHERE user_id=$1 AND log_date=$2 AND (exercise_type IS NULL OR exercise_type != 'daily_summary')
             ORDER BY logged_at ASC`,
            [req.utilizator.id, date]
        );
        res.json({ succes: true, activities: rows });
    } catch (e) {
        console.error('[GET /api/activity]', e.message);
        res.status(500).json({ eroare: 'Eroare la încărcarea activităților.' });
    }
});

app.get('/api/activity/week', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT log_date::text,
                COALESCE(SUM(steps), 0)::int       AS steps,
                COALESCE(SUM(calories_out), 0)::int AS cal,
                COALESCE(SUM(active_min), 0)::int   AS active_min
             FROM activity_logs
             WHERE user_id=$1
               AND log_date >= CURRENT_DATE - INTERVAL '6 days'
               AND (exercise_type IS NULL OR exercise_type != 'daily_summary')
             GROUP BY log_date ORDER BY log_date ASC`,
            [req.utilizator.id]
        );
        res.json({ succes: true, week: rows });
    } catch (e) {
        console.error('[GET /api/activity/week]', e.message);
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

app.post('/api/activity', autentificat,
    [
        body('exercise_type').trim().isLength({ min: 1, max: 50 }).withMessage('Tip activitate invalid.'),
        body('active_min').isInt({ min: 1, max: 480 }).withMessage('Durată invalidă.'),
        body('calories_out').isInt({ min: 0 }).withMessage('Calorii invalide.'),
        body('steps').optional({ nullable: true }).isInt({ min: 0 }),
        body('distance_km').optional({ nullable: true }).isFloat({ min: 0 }),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { exercise_type, active_min, calories_out, steps, distance_km } = req.body;
        try {
            const { rows } = await db.query(
                `INSERT INTO activity_logs (user_id, log_date, exercise_type, active_min, calories_out, steps, distance_km, source)
                 VALUES ($1, CURRENT_DATE, $2, $3, $4, $5, $6, 'MANUAL') RETURNING id, logged_at`,
                [req.utilizator.id, exercise_type, active_min, calories_out,
                 steps != null ? steps : null, distance_km != null ? distance_km : null]
            );
            logAudit({ userId: req.utilizator.id, action: 'create', resource: 'activity_logs',
                ip: req.ip, userAgent: req.headers['user-agent'], details: { exercise_type } });
            res.json({ succes: true, id: rows[0].id, logged_at: rows[0].logged_at });
        } catch (e) {
            console.error('[POST /api/activity]', e.message);
            res.status(500).json({ eroare: 'Eroare la salvare.' });
        }
    }
);

app.delete('/api/activity/:id', autentificat, async (req, res) => {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rowCount } = await db.query(
            'DELETE FROM activity_logs WHERE id=$1 AND user_id=$2 AND (exercise_type IS NULL OR exercise_type != \'daily_summary\')',
            [id, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Activitate negăsită.' });
        res.json({ succes: true });
    } catch (e) {
        res.status(500).json({ eroare: 'Eroare la ștergere.' });
    }
});

/* ─────────────────────────────────────────────
   PROGRES ZILNIC (goals-progress)
───────────────────────────────────────────── */

app.get('/api/progress', autentificat, async (req, res) => {
    const days = Math.min(parseInt(req.query.days) || 90, 365);
    try {
        const { rows } = await db.query(
            `SELECT id, log_date::text AS date, steps, calories_out::int AS cal,
                    distance_km::float AS dist, active_min::int AS time, logged_at
             FROM activity_logs
             WHERE user_id=$1 AND exercise_type='daily_summary'
               AND log_date >= CURRENT_DATE - ($2 || ' days')::interval
             ORDER BY log_date DESC`,
            [req.utilizator.id, days]
        );
        res.json({ succes: true, entries: rows });
    } catch (e) {
        console.error('[GET /api/progress]', e.message);
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

app.post('/api/progress', autentificat,
    [
        body('log_date').isISO8601().withMessage('Dată invalidă.'),
        body('steps').optional({ nullable: true }).isFloat({ min: 0 }),
        body('cal').optional({ nullable: true }).isFloat({ min: 0 }),
        body('dist').optional({ nullable: true }).isFloat({ min: 0 }),
        body('time').optional({ nullable: true }).isFloat({ min: 0 }),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { log_date, steps, cal, dist, time } = req.body;
        try {
            const { rows } = await db.query(
                `INSERT INTO activity_logs (user_id, log_date, steps, calories_out, distance_km, active_min, exercise_type, source)
                 VALUES ($1, $2, $3, $4, $5, $6, 'daily_summary', 'MANUAL') RETURNING id`,
                [req.utilizator.id, log_date,
                 steps || null, cal || null, dist || null, time ? Math.round(time) : null]
            );
            res.json({ succes: true, id: rows[0].id });
        } catch (e) {
            console.error('[POST /api/progress]', e.message);
            res.status(500).json({ eroare: 'Eroare la salvare.' });
        }
    }
);

app.put('/api/progress/:id', autentificat,
    [
        body('log_date').isISO8601().withMessage('Dată invalidă.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const id = parseInt(req.params.id);
        if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
        const { log_date, steps, cal, dist, time } = req.body;
        try {
            const { rowCount } = await db.query(
                `UPDATE activity_logs
                 SET log_date=$1, steps=$2, calories_out=$3, distance_km=$4, active_min=$5
                 WHERE id=$6 AND user_id=$7 AND exercise_type='daily_summary'`,
                [log_date, steps || null, cal || null, dist || null,
                 time ? Math.round(time) : null, id, req.utilizator.id]
            );
            if (!rowCount) return res.status(404).json({ eroare: 'Intrare negăsită.' });
            res.json({ succes: true });
        } catch (e) {
            res.status(500).json({ eroare: 'Eroare la actualizare.' });
        }
    }
);

app.delete('/api/progress/:id', autentificat, async (req, res) => {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rowCount } = await db.query(
            "DELETE FROM activity_logs WHERE id=$1 AND user_id=$2 AND exercise_type='daily_summary'",
            [id, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Intrare negăsită.' });
        res.json({ succes: true });
    } catch (e) {
        res.status(500).json({ eroare: 'Eroare la ștergere.' });
    }
});

/* ─────────────────────────────────────────────
   PLATFORMĂ MEDICALĂ
───────────────────────────────────────────── */

const MED_TYPE_MAP = {
    consultatie: 'DIAGNOSTIC', analiza: 'INVESTIGATIE',
    tratament: 'INTERVENTIE',  vaccin: 'VACCINARE',
    spitalizare: 'INTERVENTIE', altceva: 'ALT',
};
const MED_TYPE_BACK = {
    DIAGNOSTIC: 'consultatie', INVESTIGATIE: 'analiza',
    INTERVENTIE: 'tratament',  VACCINARE: 'vaccin', ALT: 'altceva',
};

app.get('/api/medical/records', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT id, date::text, type, title, description, created_at
             FROM medical_records WHERE user_id=$1 ORDER BY date DESC, created_at DESC`,
            [req.utilizator.id]
        );
        const records = rows.map(r => {
            let extra = {};
            try { extra = JSON.parse(r.description || '{}'); } catch (_) {}
            return {
                id: r.id, date: r.date,
                type: extra.page_type || MED_TYPE_BACK[r.type] || 'altceva',
                diag: r.title,
                doctor: extra.doctor || '', treat: extra.treat || '',
                notes: extra.notes || '', docs: extra.docs || '',
                createdAt: new Date(r.created_at).getTime(),
            };
        });
        res.json({ succes: true, records });
    } catch (e) {
        console.error('[GET /api/medical/records]', e.message);
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

app.post('/api/medical/records', autentificat,
    [
        body('date').isISO8601().withMessage('Dată invalidă.'),
        body('type').isIn(Object.keys(MED_TYPE_MAP)).withMessage('Tip invalid.'),
        body('diag').trim().isLength({ min: 1, max: 200 }).withMessage('Diagnosticul este obligatoriu.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { date, type, diag, doctor, treat, notes, docs } = req.body;
        const dbType = MED_TYPE_MAP[type] || 'ALT';
        const description = JSON.stringify({
            page_type: type, doctor: doctor || '', treat: treat || '',
            notes: notes || '', docs: docs || '',
        });
        try {
            const { rows } = await db.query(
                `INSERT INTO medical_records (user_id, date, type, title, description, source)
                 VALUES ($1, $2, $3, $4, $5, 'MANUAL') RETURNING id`,
                [req.utilizator.id, date, dbType, diag, description]
            );
            logAudit({ userId: req.utilizator.id, action: 'create', resource: 'medical_records',
                ip: req.ip, userAgent: req.headers['user-agent'] });
            res.json({ succes: true, id: rows[0].id });
        } catch (e) {
            console.error('[POST /api/medical/records]', e.message);
            res.status(500).json({ eroare: 'Eroare la salvare.' });
        }
    }
);

app.put('/api/medical/records/:id', autentificat,
    [
        body('date').isISO8601().withMessage('Dată invalidă.'),
        body('type').isIn(Object.keys(MED_TYPE_MAP)).withMessage('Tip invalid.'),
        body('diag').trim().isLength({ min: 1, max: 200 }).withMessage('Diagnosticul este obligatoriu.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const id = parseInt(req.params.id);
        if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
        const { date, type, diag, doctor, treat, notes, docs } = req.body;
        const dbType = MED_TYPE_MAP[type] || 'ALT';
        const description = JSON.stringify({
            page_type: type, doctor: doctor || '', treat: treat || '',
            notes: notes || '', docs: docs || '',
        });
        try {
            const { rowCount } = await db.query(
                'UPDATE medical_records SET date=$1, type=$2, title=$3, description=$4 WHERE id=$5 AND user_id=$6',
                [date, dbType, diag, description, id, req.utilizator.id]
            );
            if (!rowCount) return res.status(404).json({ eroare: 'Înregistrare negăsită.' });
            res.json({ succes: true });
        } catch (e) {
            res.status(500).json({ eroare: 'Eroare la actualizare.' });
        }
    }
);

app.delete('/api/medical/records/:id', autentificat, async (req, res) => {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rowCount } = await db.query(
            'DELETE FROM medical_records WHERE id=$1 AND user_id=$2',
            [id, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Înregistrare negăsită.' });
        logAudit({ userId: req.utilizator.id, action: 'delete', resource: 'medical_records',
            ip: req.ip, userAgent: req.headers['user-agent'] });
        res.json({ succes: true });
    } catch (e) {
        res.status(500).json({ eroare: 'Eroare la ștergere.' });
    }
});

app.get('/api/medical/vitals', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT id, log_date::text AS date, weight_kg, notes, logged_at
             FROM progress_logs WHERE user_id=$1 ORDER BY log_date DESC LIMIT 100`,
            [req.utilizator.id]
        );
        const vitals = rows.map(r => {
            let extra = {};
            try { extra = JSON.parse(r.notes || '{}'); } catch (_) {}
            return {
                id: r.id, date: r.date,
                weight: r.weight_kg ? parseFloat(r.weight_kg) : null,
                bp: extra.bp || '', glucose: extra.glucose || null, pulse: extra.pulse || null,
                createdAt: new Date(r.logged_at).getTime(),
            };
        });
        res.json({ succes: true, vitals });
    } catch (e) {
        console.error('[GET /api/medical/vitals]', e.message);
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

app.post('/api/medical/vitals', autentificat,
    [ body('date').isISO8601().withMessage('Dată invalidă.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { date, weight, bp, glucose, pulse } = req.body;
        const w = weight ? parseFloat(weight) : null;
        const notes = JSON.stringify({ bp: bp || '', glucose: glucose || null, pulse: pulse || null });
        try {
            const { rows } = await db.query(
                `INSERT INTO progress_logs (user_id, log_date, weight_kg, notes)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (user_id, log_date) DO UPDATE
                   SET weight_kg = EXCLUDED.weight_kg, notes = EXCLUDED.notes
                 RETURNING id`,
                [req.utilizator.id, date, w, notes]
            );
            res.json({ succes: true, id: rows[0].id });
        } catch (e) {
            console.error('[POST /api/medical/vitals]', e.message);
            res.status(500).json({ eroare: 'Eroare la salvare.' });
        }
    }
);

app.put('/api/medical/vitals/:id', autentificat,
    [ body('date').isISO8601().withMessage('Dată invalidă.') ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const id = parseInt(req.params.id);
        if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
        const { date, weight, bp, glucose, pulse } = req.body;
        const w = weight ? parseFloat(weight) : null;
        const notes = JSON.stringify({ bp: bp || '', glucose: glucose || null, pulse: pulse || null });
        try {
            const { rowCount } = await db.query(
                'UPDATE progress_logs SET log_date=$1, weight_kg=$2, notes=$3 WHERE id=$4 AND user_id=$5',
                [date, w, notes, id, req.utilizator.id]
            );
            if (!rowCount) return res.status(404).json({ eroare: 'Intrare negăsită.' });
            res.json({ succes: true });
        } catch (e) {
            res.status(500).json({ eroare: 'Eroare la actualizare.' });
        }
    }
);

app.delete('/api/medical/vitals/:id', autentificat, async (req, res) => {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rowCount } = await db.query(
            'DELETE FROM progress_logs WHERE id=$1 AND user_id=$2',
            [id, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Intrare negăsită.' });
        res.json({ succes: true });
    } catch (e) {
        res.status(500).json({ eroare: 'Eroare la ștergere.' });
    }
});

app.get('/api/medical/appointments', autentificat, async (req, res) => {
    try {
        const { rows } = await db.query(
            `SELECT id, scheduled_at, type, status, notes, created_at
             FROM appointments WHERE user_id=$1 ORDER BY scheduled_at DESC`,
            [req.utilizator.id]
        );
        const appointments = rows.map(r => {
            let extra = {};
            try { extra = JSON.parse(r.notes || '{}'); } catch (_) {}
            const dt = new Date(r.scheduled_at);
            const statusMap = { PENDING: 'viitoare', CONFIRMED: 'viitoare', CANCELLED: 'anulata', COMPLETED: 'finalizata' };
            return {
                id: r.id,
                date: dt.toISOString().split('T')[0],
                time: dt.toTimeString().slice(0, 5),
                type: r.type === 'FIZIC' ? 'clinica' : 'online',
                status: statusMap[r.status] || 'viitoare',
                nutId: extra.nutId || '', nutName: extra.nutName || '', note: extra.note || '',
                createdAt: new Date(r.created_at).getTime(),
            };
        });
        res.json({ succes: true, appointments });
    } catch (e) {
        console.error('[GET /api/medical/appointments]', e.message);
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

app.post('/api/medical/appointments', autentificat,
    [
        body('date').isISO8601().withMessage('Dată invalidă.'),
        body('time').matches(/^\d{2}:\d{2}$/).withMessage('Oră invalidă.'),
        body('nut_name').trim().isLength({ min: 1 }).withMessage('Nutriționistul este obligatoriu.'),
    ],
    async (req, res) => {
        const erori = validationResult(req);
        if (!erori.isEmpty()) return res.status(400).json({ eroare: erori.array()[0].msg });
        const { date, time, type, nut_id, nut_name, note } = req.body;
        const dbType = type === 'clinica' ? 'FIZIC' : 'ONLINE';
        const scheduled_at = new Date(date + 'T' + time + ':00').toISOString();
        const notes = JSON.stringify({ nutId: nut_id || '', nutName: nut_name || '', note: note || '' });
        try {
            const { rows } = await db.query(
                `INSERT INTO appointments (user_id, scheduled_at, type, status, notes)
                 VALUES ($1, $2, $3, 'PENDING', $4) RETURNING id`,
                [req.utilizator.id, scheduled_at, dbType, notes]
            );
            res.json({ succes: true, id: rows[0].id });
        } catch (e) {
            console.error('[POST /api/medical/appointments]', e.message);
            res.status(500).json({ eroare: 'Eroare la creare programare.' });
        }
    }
);

app.put('/api/medical/appointments/:id/cancel', autentificat, async (req, res) => {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ eroare: 'ID invalid.' });
    try {
        const { rowCount } = await db.query(
            "UPDATE appointments SET status='CANCELLED', updated_at=NOW() WHERE id=$1 AND user_id=$2",
            [id, req.utilizator.id]
        );
        if (!rowCount) return res.status(404).json({ eroare: 'Programare negăsită.' });
        res.json({ succes: true });
    } catch (e) {
        res.status(500).json({ eroare: 'Eroare.' });
    }
});

/* ─────────────────────────────────────────────
   404 — Pagina nu a fost găsită
───────────────────────────────────────────── */

app.use((req, res) => {
    /* Cererile API returnează JSON; celelalte primesc pagina HTML */
    if (req.path.startsWith('/api/'))
        return res.status(404).json({ eroare: 'Rută inexistentă.' });
    res.status(404).sendFile(PUB('errors/404.html'));
});

/* ─────────────────────────────────────────────
   500 — Eroare internă (middleware global)
───────────────────────────────────────────── */

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
    console.error('[SERVER] Eroare neprinsă:', err.message);
    if (req.path.startsWith('/api/'))
        return res.status(500).json({ eroare: 'Eroare internă de server.' });
    res.status(500).sendFile(PUB('errors/500.html'));
});

/* ─────────────────────────────────────────────
   PORNIRE SERVER
───────────────────────────────────────────── */

app.listen(PORT, () => {
    console.log('\n──────────────────────────────────────────');
    console.log(`  VitalisAI   →  http://localhost:${PORT}`);
    console.log(`  Mediu       →  ${process.env.NODE_ENV || 'development'}`);
    console.log('  Oprire      →  Ctrl + C');
    console.log('──────────────────────────────────────────\n');
});
