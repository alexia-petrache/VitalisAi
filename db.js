/**
 * db.js — Conexiune PostgreSQL prin pool de conexiuni
 *
 * Folosit în server.js:
 *   const db = require('./db');
 *   const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
 */

require('dotenv').config();
const { Pool } = require('pg');

/* Pool-ul menține mai multe conexiuni deschise simultan —
   mai eficient decât a deschide/închide la fiecare cerere */
const pool = new Pool({
    host:     process.env.DB_HOST     || 'localhost',
    port:     Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME     || 'vitalisai',
    user:     process.env.DB_USER     || 'maria_alexia',
    password: process.env.DB_PASSWORD || 'alexiamaria399',
    /* Număr maxim de conexiuni simultane */
    max: 10,
    /* Timp de așteptare înainte să arunci eroare dacă nu e conexiune liberă */
    connectionTimeoutMillis: 5000,
    /* Timp maxim cât o conexiune inactivă rămâne deschisă */
    idleTimeoutMillis: 30000,
});

/* Verificare conexiune la pornirea serverului */
pool.connect((err, client, release) => {
    if (err) {
        console.error('[DB] ✗ Eroare conexiune PostgreSQL:', err.message);
        console.error('[DB]   Verifică credențialele din .env');
        return;
    }
    release();
    console.log('[DB] ✓ Conectat la PostgreSQL —', process.env.DB_NAME);
});

/* Tratăm erorile neprinse de pe conexiunile idle din pool */
pool.on('error', (err) => {
    console.error('[DB] Eroare neașteptată pe conexiune idle:', err.message);
});

module.exports = pool;
