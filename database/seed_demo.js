/**
 * seed_demo.js — populează contul ADMIN cu o "ultimă săptămână" de activitate realistă.
 *
 *   node database/seed_demo.js
 *
 * Datele personale (jurnal alimentar, progres, somn, dispoziție, obiective) merg pe
 * contul admin existent: admin@vitalisai.ro / Admin1234!
 *
 * Pentru forum și chat e nevoie de alți participanți, așa că se creează și două
 * conturi de comunitate (parola: Demo1234!):
 *   ioana@vitalisai.ro, vlad@vitalisai.ro
 *
 * Idempotent: curăță datele demo (fără să șteargă contul admin) și le reinserează
 * cu date relative la ziua curentă.
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../db');

const q = (sql, params) => db.query(sql, params);

const dayISO = (offset) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
};
const at = (offset, time) => `${dayISO(offset)}T${time}`;

// [nume, cantitate, unitate, kcal, proteine, carbo, grăsimi]
const MIC_DEJUN = [
    ['Omletă cu trei ouă și brânză', 1, 'porție', 380, 25, 3, 30],
    ['Ovăz cu banană și miere', 1, 'bol', 420, 12, 70, 9],
    ['Iaurt grecesc cu fructe de pădure și nuci', 1, 'bol', 310, 20, 25, 15],
    ['Pâine integrală cu avocado și ou', 2, 'felii', 360, 14, 30, 20],
    ['Clătite proteice cu fructe', 1, 'porție', 400, 28, 45, 12],
    ['Smoothie verde cu spanac și banană', 400, 'ml', 280, 10, 48, 6],
    ['Brânză cottage cu roșii cherry', 1, 'bol', 250, 26, 10, 9],
];
const PRANZ = [
    ['Piept de pui la grătar cu orez și legume', 1, 'porție', 620, 52, 60, 18],
    ['Ciorbă de văcuță cu felie de pâine', 1, 'porție', 380, 24, 32, 15],
    ['Somon la cuptor cu cartofi dulci', 1, 'porție', 580, 40, 45, 25],
    ['Paste integrale cu curcan și sos de roșii', 1, 'porție', 640, 38, 80, 16],
    ['Salată Caesar cu pui', 1, 'bol', 480, 35, 22, 26],
    ['Tocăniță de legume cu vită', 1, 'porție', 520, 38, 38, 22],
    ['Wrap cu hummus și legume', 1, 'bucată', 450, 18, 52, 18],
];
const CINA = [
    ['Salată cu ton și ou fiert', 1, 'bol', 380, 30, 12, 22],
    ['Tocăniță de legume cu pui', 1, 'porție', 450, 35, 35, 18],
    ['Brânză cottage cu castraveți', 1, 'bol', 240, 28, 10, 8],
    ['Omletă cu spanac și ciuperci', 1, 'porție', 320, 22, 6, 24],
    ['Supă cremă de legume', 1, 'bol', 220, 8, 28, 9],
    ['File de păstrăv cu broccoli', 1, 'porție', 410, 38, 14, 22],
    ['Salată grecească cu brânză feta', 1, 'bol', 360, 14, 18, 26],
];
const GUSTARE = [
    ['Măr cu unt de arahide', 1, 'bucată', 240, 7, 28, 12],
    ['Shake proteic cu lapte', 1, 'porție', 180, 30, 8, 3],
    ['Migdale crude', 30, 'g', 175, 6, 6, 15],
    ['Banană', 1, 'bucată', 105, 1, 27, 0],
    ['Baton proteic', 1, 'bucată', 210, 20, 22, 7],
    ['Morcovi cu hummus', 1, 'porție', 160, 5, 18, 8],
];

async function main() {
    // contul admin trebuie să existe deja (din data_base.sql)
    const adminRow = await q('SELECT id FROM users WHERE email=$1', ['admin@vitalisai.ro']);
    if (!adminRow.rows.length) {
        console.error('✗ Contul admin@vitalisai.ro nu există. Rulează mai întâi database/data_base.sql.');
        process.exit(1);
    }
    const admin = adminRow.rows[0].id;

    console.log('→ curăț datele demo existente...');
    // include 'andrei@...' moștenit dintr-o variantă veche a seed-ului, ca să fie șters
    const legacyEmails = ['ioana@vitalisai.ro', 'vlad@vitalisai.ro', 'andrei@vitalisai.ro'];
    const sec = await q('SELECT id FROM users WHERE email = ANY($1)', [legacyEmails]);
    const secIds = sec.rows.map(r => r.id);
    const everyone = [admin, ...secIds];

    // conversațiile în care e implicat oricare cont demo (cascade pe membri + mesaje)
    await q(`DELETE FROM conversations WHERE id IN (
               SELECT conversation_id FROM conversation_members WHERE user_id = ANY($1))`, [everyone]);
    // ștergem conturile de comunitate (cascade pe tot ce au creat)
    if (secIds.length) await q('DELETE FROM users WHERE id = ANY($1)', [secIds]);
    // curățăm datele personale ale adminului (FĂRĂ a șterge contul)
    for (const t of ['food_entries', 'progress_logs', 'activity_logs', 'sleep_logs', 'mood_journal', 'goals']) {
        await q(`DELETE FROM ${t} WHERE user_id=$1`, [admin]);
    }
    await q('DELETE FROM forum_posts WHERE user_id=$1', [admin]);        // cascade comentarii/like-uri
    await q('DELETE FROM forum_comments WHERE user_id=$1', [admin]);
    await q('DELETE FROM forum_likes WHERE user_id=$1', [admin]);
    await q(`DELETE FROM audit_logs WHERE user_id=$1 AND action='LOGIN'`, [admin]);

    console.log('→ creez conturile de comunitate (Ioana, Vlad)...');
    const hash = bcrypt.hashSync('Demo1234!', 12);
    const ins = await q(
        `INSERT INTO users (full_name, email, password_hash, role, is_verified, is_active, last_login_at, created_at)
         VALUES
           ('Ioana Munteanu', 'ioana@vitalisai.ro', $1, 'USER', TRUE, TRUE, NOW() - INTERVAL '1 day',  NOW() - INTERVAL '24 days'),
           ('Vlad Georgescu', 'vlad@vitalisai.ro',  $1, 'USER', TRUE, TRUE, NOW() - INTERVAL '2 days',  NOW() - INTERVAL '17 days')
         RETURNING id, email`, [hash]);
    const id = {};
    ins.rows.forEach(r => { id[r.email] = r.id; });
    const ioana = id['ioana@vitalisai.ro'], vlad = id['vlad@vitalisai.ro'];
    for (const uid of [ioana, vlad]) {
        await q('INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [uid]);
        await q('INSERT INTO privacy_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [uid]);
    }

    console.log('→ profil fizic pentru admin (ca să se calculeze obiectivul caloric)...');
    await q(`INSERT INTO physical_profiles (user_id, height_cm, weight_kg, target_weight, age, gender, activity_level, goal)
             VALUES ($1,168,64,58,27,'feminin','moderat','slabire')
             ON CONFLICT (user_id) DO UPDATE SET
               height_cm=EXCLUDED.height_cm, weight_kg=EXCLUDED.weight_kg, target_weight=EXCLUDED.target_weight,
               age=EXCLUDED.age, gender=EXCLUDED.gender, activity_level=EXCLUDED.activity_level, goal=EXCLUDED.goal`,
        [admin]);
    await q('INSERT INTO user_preferences (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING', [admin]);

    console.log('→ jurnal alimentar (7 zile) pentru admin...');
    for (let i = 6; i >= 0; i--) {
        const meals = [
            ['mic_dejun', MIC_DEJUN[i % MIC_DEJUN.length], '08:20:00'],
            ['pranz',     PRANZ[i % PRANZ.length],         '13:10:00'],
            ['gustare',   GUSTARE[i % GUSTARE.length],     '16:40:00'],
            ['cina',      CINA[i % CINA.length],           '19:50:00'],
        ];
        for (const [meal, f, time] of meals) {
            await q(
                `INSERT INTO food_entries
                   (user_id, entry_date, meal_type, food_name, quantity, unit, calories, protein_g, carbs_g, fat_g, created_at)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
                [admin, dayISO(i), meal, f[0], f[1], f[2], f[3], f[4], f[5], f[6], at(i, time)]
            );
        }
    }

    console.log('→ tracking zilnic (progres, activitate, somn, dispoziție)...');
    for (let i = 6; i >= 0; i--) {
        const weight = (64 - (6 - i) * 0.12).toFixed(1);
        const steps  = 6500 + Math.round(Math.random() * 5000);
        await q(`INSERT INTO progress_logs (user_id, log_date, weight_kg, calories_consumed, calories_burned, water_ml, logged_at)
                 VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, log_date) DO NOTHING`,
            [admin, dayISO(i), weight, 1900 + Math.round(Math.random() * 400), 400 + Math.round(Math.random() * 350), 1800 + Math.round(Math.random() * 900), at(i, '21:00:00')]);
        await q(`INSERT INTO activity_logs (user_id, log_date, steps, active_min, calories_out, exercise_type, distance_km, logged_at)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [admin, dayISO(i), steps, 30 + Math.round(Math.random() * 50), 350 + Math.round(Math.random() * 300),
             ['Alergare','Sală','Mers pe jos','Ciclism','Yoga'][i % 5], (steps / 1350).toFixed(2), at(i, '18:30:00')]);
        await q(`INSERT INTO sleep_logs (user_id, log_date, bedtime, wake_time, duration_min, quality)
                 VALUES ($1,$2,'23:30','07:00',$3,$4) ON CONFLICT (user_id, log_date) DO NOTHING`,
            [admin, dayISO(i), 420 + Math.round(Math.random() * 60), 3 + (i % 3)]);
        await q(`INSERT INTO mood_journal (user_id, log_date, mood, energy, stress, notes)
                 VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id, log_date) DO NOTHING`,
            [admin, dayISO(i), 3 + (i % 3), 3 + ((i + 1) % 3), 1 + (i % 3), null]);
    }

    console.log('→ obiective (goals) pentru admin...');
    await q(`INSERT INTO goals (user_id, type, target_value, unit, start_date, status, created_at) VALUES
               ($1,'GREUTATE_TINTA',76,'kg', CURRENT_DATE - 8, 'ACTIV', NOW() - INTERVAL '8 days'),
               ($1,'PASI_ZILNICI',10000,'pași', CURRENT_DATE - 8, 'ACTIV', NOW() - INTERVAL '8 days'),
               ($1,'APA_ZILNICA',2500,'ml', CURRENT_DATE - 8, 'ACTIV', NOW() - INTERVAL '8 days')`,
        [admin]);

    console.log('→ forum: postări, comentarii, like-uri...');
    const cat = {};
    (await q(`SELECT id, slug FROM forum_categories`)).rows.forEach(r => { cat[r.slug] = r.id; });

    const p1 = (await q(`INSERT INTO forum_posts (user_id, category_id, title, content, created_at) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [admin, cat['fitness'], 'Prima mea săptămână de antrenament — cum vă mențineți motivația?',
         'Salut! Tocmai am terminat prima săptămână în care chiar am ținut totul în jurnal: mâncare, pași, somn. Mă simt mult mai conștient de ce mănânc. Voi cum reușiți să nu renunțați după primele zile?', at(6, '10:15:00')])).rows[0].id;
    const p2 = (await q(`INSERT INTO forum_posts (user_id, category_id, title, content, created_at) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [ioana, cat['nutritie'], 'Rețetă de mic dejun proteic în 5 minute',
         'Iaurt grecesc + fructe de pădure + o lingură de unt de migdale + fulgi de ovăz. ~30g proteine și te ține sătul până la prânz. Simplu și rapid pentru diminețile aglomerate.', at(5, '08:40:00')])).rows[0].id;
    const p3 = (await q(`INSERT INTO forum_posts (user_id, category_id, title, content, created_at) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [vlad, cat['retete'], 'Salată completă pentru prânzul de la birou',
         'Quinoa, năut, castraveți, roșii cherry, feta și dressing de lămâie. O fac duminică pentru toată săptămâna. Se păstrează perfect 3-4 zile la frigider.', at(4, '12:05:00')])).rows[0].id;
    const p4 = (await q(`INSERT INTO forum_posts (user_id, category_id, title, content, created_at) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [admin, cat['general'], 'Sfaturi pentru cineva care abia începe?',
         'Folosesc platforma de o săptămână ca să-mi pun ordine în alimentație și mișcare. Ce v-a ajutat cel mai mult la început?', at(2, '20:30:00')])).rows[0].id;

    const comments = [
        [p1, ioana, 'Felicitări pentru prima săptămână! Mie mi-a ajutat să-mi pregătesc mâncarea din timp.', at(6, '11:00:00')],
        [p1, vlad,  'Cheia e consecvența, nu perfecțiunea. Ține-o tot așa!', at(5, '09:20:00')],
        [p2, admin, 'Tocmai am încercat-o azi dimineață, super bună. Mulțumesc!', at(5, '09:05:00')],
        [p3, ioana, 'Genială ideea cu meal prep-ul de duminică.', at(3, '14:10:00')],
        [p4, vlad,  'Bea apă și loghează tot, chiar și zilele mai slabe. Ajută enorm.', at(2, '21:15:00')],
    ];
    for (const [post, uid, content, ts] of comments)
        await q(`INSERT INTO forum_comments (post_id, user_id, content, created_at) VALUES ($1,$2,$3,$4)`, [post, uid, content, ts]);

    const likes = [[p1, ioana], [p1, vlad], [p2, admin], [p2, vlad], [p3, admin], [p3, ioana], [p4, ioana], [p4, vlad]];
    for (const [post, uid] of likes)
        await q(`INSERT INTO forum_likes (user_id, post_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [uid, post]);
    await q(`UPDATE forum_posts fp SET
               likes_count    = (SELECT COUNT(*) FROM forum_likes fl WHERE fl.post_id = fp.id),
               comments_count = (SELECT COUNT(*) FROM forum_comments fc WHERE fc.post_id = fp.id)`);

    console.log('→ chat: conversație directă + grup...');
    const dm = (await q(`INSERT INTO conversations (type, created_by, created_at) VALUES ('direct',$1,$2) RETURNING id`,
        [admin, at(5, '18:00:00')])).rows[0].id;
    await q(`INSERT INTO conversation_members (conversation_id, user_id, last_read_at) VALUES ($1,$2,NOW()),($1,$3,NOW())`,
        [dm, admin, ioana]);
    for (const [uid, content, ts] of [
        [admin, 'Salut Ioana! Am văzut rețeta ta de mic dejun, exact ce căutam 🙌', at(5, '18:01:00')],
        [ioana, 'Mă bucur! Spune-mi cum ți se pare după câteva zile.', at(5, '18:05:00')],
        [admin, 'Deja mă ține sătul până la prânz. Mersi mult!', at(3, '09:30:00')],
        [ioana, 'Super! Dacă vrei, îți trimit și una pentru cină.', at(3, '09:32:00')],
        [admin, 'Da, te rog! 😄', at(1, '19:10:00')],
    ]) await q(`INSERT INTO messages (conversation_id, user_id, content, created_at) VALUES ($1,$2,$3,$4)`, [dm, uid, content, ts]);

    const grp = (await q(`INSERT INTO conversations (type, name, avatar, created_by, created_at) VALUES ('group',$1,$2,$3,$4) RETURNING id`,
        ['Echipa Fitness 💪', '💪', admin, at(4, '17:00:00')])).rows[0].id;
    await q(`INSERT INTO conversation_members (conversation_id, user_id, role, last_read_at) VALUES
               ($1,$2,'admin',NOW()),($1,$3,'member',NOW()),($1,$4,'member',NOW())`, [grp, admin, ioana, vlad]);
    for (const [uid, content, ts] of [
        [admin, 'Am creat un grup ca să ne ținem reciproc motivați 💪', at(4, '17:01:00')],
        [vlad,  'Perfect! Cine vine la alergat sâmbătă dimineață?', at(4, '17:30:00')],
        [ioana, 'Eu vin! La 9 în parc?', at(4, '18:00:00')],
        [admin, 'Sună bine, ne vedem acolo 🏃', at(2, '08:15:00')],
    ]) await q(`INSERT INTO messages (conversation_id, user_id, content, created_at) VALUES ($1,$2,$3,$4)`, [grp, uid, content, ts]);

    console.log('→ audit logs (autentificări pe parcursul săptămânii)...');
    for (let i = 6; i >= 0; i--)
        await q(`INSERT INTO audit_logs (user_id, action, resource, ip_address, created_at)
                 VALUES ($1,'LOGIN','auth','127.0.0.1',$2)`, [admin, at(i, '08:05:00')]);

    const f = (await q('SELECT COUNT(*) c FROM food_entries WHERE user_id=$1', [admin])).rows[0].c;
    const posts = (await q('SELECT COUNT(*) c FROM forum_posts')).rows[0].c;
    const msgs = (await q('SELECT COUNT(*) c FROM messages')).rows[0].c;
    console.log('\n✓ Gata!');
    console.log(`  date personale -> contul admin (${f} intrări jurnal, 7 zile tracking, 3 obiective)`);
    console.log(`  forum: ${posts} postări   chat: ${msgs} mesaje   (+ 2 conturi comunitate: Ioana, Vlad / Demo1234!)`);
    console.log(`\n  Loghează-te:  admin@vitalisai.ro  /  Admin1234!`);
    process.exit(0);
}

main().catch(err => { console.error('Eroare seed:', err.message); process.exit(1); });
