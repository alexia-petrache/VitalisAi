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
const { body, validationResult } = require('express-validator');
const db        = require('./db');          // pool PostgreSQL

const app  = express();
const PORT = process.env.PORT || 3000;

/* ─────────────────────────────────────────────
   MIDDLEWARE GLOBAL
───────────────────────────────────────────── */

app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc:  ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
                styleSrc:   ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
                fontSrc:    ["'self'", "https://fonts.gstatic.com"],
                imgSrc:     ["'self'", "data:"],
                connectSrc: ["'self'"],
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
        return res.status(403).sendFile(PUB('403.html'));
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
app.get('/login',         (_req, res) => res.sendFile(PUB('login.html')));
app.get('/register',      (_req, res) => res.sendFile(PUB('register.html')));
app.get('/dashboard',     (_req, res) => res.sendFile(PUB('dashboard.html')));
app.get('/profile',       (_req, res) => res.sendFile(PUB('profile.html')));
app.get('/account',       (_req, res) => res.sendFile(PUB('account.html')));
app.get('/food-journal',       (_req, res) => res.sendFile(PUB('food-journal.html')));
app.get('/physical-activity', (_req, res) => res.sendFile(PUB('physical-activity.html')));
app.get('/goals-progress',   (_req, res) => res.sendFile(PUB('goals-progress.html')));
app.get('/forum',            (_req, res) => res.sendFile(PUB('forum.html')));
app.get('/admin',              (_req, res) => res.sendFile(PUB('admin.html')));

/* ─────────────────────────────────────────────
   POST /api/auth/register
   Înregistrează un utilizator nou în baza de date
───────────────────────────────────────────── */

app.post('/api/auth/register',
    [
        body('fullName').trim().isLength({ min: 3 }).withMessage('Minim 3 caractere.'),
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
                utilizator: { id: user.id, fullName: user.full_name, email: user.email },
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
    [
        body('identifier').trim().notEmpty().withMessage('Câmp obligatoriu.'),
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
                [identifier.toLowerCase()]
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
    [ body('fullName').trim().isLength({ min: 3, max: 80 }).withMessage('Numele trebuie să aibă între 3 și 80 de caractere.') ],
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
        body('food_name').trim().isLength({ min: 1, max: 200 }).withMessage('Numele alimentului este obligatoriu.'),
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
        body('food_name').optional().trim().isLength({ min:1, max:200 }),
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
   404 — Pagina nu a fost găsită
───────────────────────────────────────────── */

app.use((req, res) => {
    /* Cererile API returnează JSON; celelalte primesc pagina HTML */
    if (req.path.startsWith('/api/'))
        return res.status(404).json({ eroare: 'Rută inexistentă.' });
    res.status(404).sendFile(PUB('404.html'));
});

/* ─────────────────────────────────────────────
   500 — Eroare internă (middleware global)
───────────────────────────────────────────── */

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
    console.error('[SERVER] Eroare neprinsă:', err.message);
    if (req.path.startsWith('/api/'))
        return res.status(500).json({ eroare: 'Eroare internă de server.' });
    res.status(500).sendFile(PUB('500.html'));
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
