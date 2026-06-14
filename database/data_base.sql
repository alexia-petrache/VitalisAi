-- ================================================================
--  VitalisAI — Schema completă PostgreSQL
--  Rulează în pgAdmin: Query Tool → F5
--  Crează mai întâi baza de date "vitalisai"
-- ================================================================


-- ----------------------------------------------------------------
-- CURĂȚARE (decomentează doar la reinstalare completă)
-- ----------------------------------------------------------------
/*
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
*/


-- ================================================================
--  TRIGGER HELPER — actualizează updated_at automat
-- ================================================================
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;


-- ================================================================
--  BLOC 1 — UTILIZATORI & AUTENTIFICARE
-- ================================================================

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL       PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'USER'
                      CHECK (role IN ('USER','NUTRITIONIST','DOCTOR','MODERATOR','ADMIN')),
    avatar_url    VARCHAR(500),
    is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_users_upd BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ────────────────────────────────────────────────────────────────
--  Date fizice (pasul 2 din înregistrare)
-- ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS physical_profiles (
    id             SERIAL      PRIMARY KEY,
    user_id        INTEGER     NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    height_cm      DECIMAL(5,1) CHECK (height_cm BETWEEN 100 AND 250),
    weight_kg      DECIMAL(5,2) CHECK (weight_kg BETWEEN 30  AND 300),
    target_weight  DECIMAL(5,2) CHECK (target_weight BETWEEN 30 AND 300),
    age            SMALLINT     CHECK (age BETWEEN 10 AND 120),
    gender         VARCHAR(20)  CHECK (gender IN ('masculin','feminin','altul')),
    activity_level VARCHAR(20)  CHECK (activity_level IN
                       ('sedentar','usor_activ','moderat','activ','foarte_activ')),
    goal           VARCHAR(30)  CHECK (goal IN
                       ('slabire','mentinere','masa_musculara','sanatate_generala')),
    bmi            DECIMAL(4,1) GENERATED ALWAYS AS  -- calculat automat
                       (CASE WHEN height_cm > 0
                            THEN ROUND((weight_kg / POWER(height_cm/100.0, 2))::NUMERIC, 1)
                            ELSE NULL END) STORED,
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_physical_upd BEFORE UPDATE ON physical_profiles
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ────────────────────────────────────────────────────────────────
--  Preferințe utilizator (temă, limbă, notificări)
-- ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_preferences (
    user_id           INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    theme             VARCHAR(10)  NOT NULL DEFAULT 'light'
                          CHECK (theme IN ('light','dark','system')),
    language          VARCHAR(5)   NOT NULL DEFAULT 'ro'
                          CHECK (language IN ('ro','en')),
    -- notificări
    notif_daily_tips  BOOLEAN NOT NULL DEFAULT TRUE,
    notif_reminders   BOOLEAN NOT NULL DEFAULT TRUE,
    notif_forum       BOOLEAN NOT NULL DEFAULT TRUE,
    notif_weekly_summary BOOLEAN NOT NULL DEFAULT TRUE,
    -- accesibilitate
    font_size         VARCHAR(10)  NOT NULL DEFAULT 'normal'
                          CHECK (font_size IN ('normal','large','xlarge')),
    high_contrast     BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_prefs_upd BEFORE UPDATE ON user_preferences
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ────────────────────────────────────────────────────────────────
--  Setări confidențialitate — câmp cu câmp
-- ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS privacy_settings (
    user_id              INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    -- 'public' | 'friends' | 'private'
    show_weight          VARCHAR(10) NOT NULL DEFAULT 'private',
    show_height          VARCHAR(10) NOT NULL DEFAULT 'private',
    show_age             VARCHAR(10) NOT NULL DEFAULT 'public',
    show_medical_history VARCHAR(10) NOT NULL DEFAULT 'private',
    show_allergies       VARCHAR(10) NOT NULL DEFAULT 'private',
    show_goals           VARCHAR(10) NOT NULL DEFAULT 'public',
    show_achievements    VARCHAR(10) NOT NULL DEFAULT 'public',
    show_forum_activity  VARCHAR(10) NOT NULL DEFAULT 'public',
    anonymous_posts_default BOOLEAN  NOT NULL DEFAULT FALSE,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_privacy_vals CHECK (
        show_weight IN ('public','friends','private') AND
        show_height IN ('public','friends','private') AND
        show_medical_history IN ('public','friends','private')
    )
);
CREATE TRIGGER trg_privacy_upd BEFORE UPDATE ON privacy_settings
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- ────────────────────────────────────────────────────────────────
--  Conexiuni OAuth2 (Google / Apple / Microsoft)
-- ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS oauth_connections (
    id          SERIAL      PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider    VARCHAR(20) NOT NULL CHECK (provider IN ('google','apple','microsoft')),
    provider_id VARCHAR(255) NOT NULL,
    email       VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_id)
);
CREATE INDEX IF NOT EXISTS idx_oauth_user ON oauth_connections(user_id);

-- ────────────────────────────────────────────────────────────────
--  GDPR — cereri export / ștergere date
-- ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS data_requests (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type         VARCHAR(10) NOT NULL CHECK (type IN ('EXPORT','DELETE')),
    status       VARCHAR(15) NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','PROCESSING','COMPLETED','FAILED')),
    file_url     VARCHAR(500),    -- URL fișier generat la EXPORT
    requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);


-- ================================================================
--  BLOC 2 — JURNAL ZILNIC & STARE
-- ================================================================

-- Cum te simți azi?
CREATE TABLE IF NOT EXISTS mood_journal (
    id         SERIAL     PRIMARY KEY,
    user_id    INTEGER    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date   DATE       NOT NULL,
    mood       SMALLINT   NOT NULL CHECK (mood BETWEEN 1 AND 5),
                -- 1=Rău, 2=Slab, 3=Ok, 4=Bine, 5=Excelent
    energy     SMALLINT   CHECK (energy BETWEEN 1 AND 5),
    stress     SMALLINT   CHECK (stress BETWEEN 1 AND 5),
    notes      TEXT,
    logged_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, log_date)
);
CREATE INDEX IF NOT EXISTS idx_mood_user_date ON mood_journal(user_id, log_date DESC);

-- Somn
CREATE TABLE IF NOT EXISTS sleep_logs (
    id            SERIAL     PRIMARY KEY,
    user_id       INTEGER    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date      DATE       NOT NULL,
    bedtime       TIME,
    wake_time     TIME,
    duration_min  SMALLINT   CHECK (duration_min BETWEEN 0 AND 1440),
    quality       SMALLINT   CHECK (quality BETWEEN 1 AND 5),
    notes         TEXT,
    UNIQUE (user_id, log_date)
);

-- Activitate fizică
CREATE TABLE IF NOT EXISTS activity_logs (
    id            SERIAL      PRIMARY KEY,
    user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date      DATE        NOT NULL,
    steps         INTEGER     CHECK (steps >= 0),
    active_min    SMALLINT    CHECK (active_min >= 0),
    calories_out  INTEGER     CHECK (calories_out >= 0),
    exercise_type VARCHAR(50),
    distance_km   DECIMAL(6,2) CHECK (distance_km >= 0),
    source        VARCHAR(20) DEFAULT 'MANUAL'
                      CHECK (source IN ('MANUAL','GOOGLE_FIT','APPLE_HEALTH','FITBIT','GARMIN','SAMSUNG')),
    logged_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_activity_user_date ON activity_logs(user_id, log_date DESC);

-- Progres greutate + calorii (existent, păstrat)
CREATE TABLE IF NOT EXISTS progress_logs (
    id                SERIAL      PRIMARY KEY,
    user_id           INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date          DATE        NOT NULL,
    weight_kg         DECIMAL(5,2) CHECK (weight_kg BETWEEN 30 AND 300),
    calories_consumed INTEGER     CHECK (calories_consumed >= 0),
    calories_burned   INTEGER     CHECK (calories_burned  >= 0),
    water_ml          INTEGER     CHECK (water_ml >= 0),
    notes             TEXT,
    logged_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, log_date)
);
CREATE INDEX IF NOT EXISTS idx_progress_user_date ON progress_logs(user_id, log_date DESC);

-- Statistici săptămânale (cache calculat/backend)
CREATE TABLE IF NOT EXISTS weekly_summaries (
    id             SERIAL      PRIMARY KEY,
    user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    week_start     DATE        NOT NULL,
    avg_weight     DECIMAL(5,2),
    avg_calories   INTEGER,
    avg_steps      INTEGER,
    avg_sleep_min  SMALLINT,
    avg_mood       DECIMAL(3,1),
    total_workouts SMALLINT,
    generated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, week_start)
);


-- ================================================================
--  BLOC 3 — NUTRIȚIE & ALIMENTE
-- ================================================================

-- Baza de date alimente
CREATE TABLE IF NOT EXISTS foods (
    id            SERIAL       PRIMARY KEY,
    barcode       VARCHAR(30)  UNIQUE,
    name          VARCHAR(200) NOT NULL,
    brand         VARCHAR(100),
    category      VARCHAR(50),
    serving_g     DECIMAL(6,1) NOT NULL DEFAULT 100,
    calories      DECIMAL(7,2) CHECK (calories >= 0),
    proteins_g    DECIMAL(6,2) CHECK (proteins_g >= 0),
    carbs_g       DECIMAL(6,2) CHECK (carbs_g >= 0),
    fats_g        DECIMAL(6,2) CHECK (fats_g >= 0),
    fiber_g       DECIMAL(6,2) CHECK (fiber_g >= 0),
    sugar_g       DECIMAL(6,2) CHECK (sugar_g >= 0),
    sodium_mg     DECIMAL(7,2) CHECK (sodium_mg >= 0),
    source        VARCHAR(20)  DEFAULT 'MANUAL'
                      CHECK (source IN ('MANUAL','OPENFOODFACTS','USDA')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_foods_barcode ON foods(barcode);
CREATE INDEX IF NOT EXISTS idx_foods_name    ON foods USING gin(to_tsvector('romanian', name));

-- Jurnal alimentar zilnic
CREATE TABLE IF NOT EXISTS food_diary (
    id         SERIAL      PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_id    INTEGER     NOT NULL REFERENCES foods(id),
    log_date   DATE        NOT NULL,
    meal_type  VARCHAR(15) NOT NULL
                   CHECK (meal_type IN ('micul_dejun','pranz','cina','gustare')),
    quantity_g DECIMAL(7,1) NOT NULL CHECK (quantity_g > 0),
    logged_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_food_diary_user_date ON food_diary(user_id, log_date DESC);

-- Intrări libere jurnal alimentar (fără bază de date alimente)
CREATE TABLE IF NOT EXISTS food_entries (
    id          SERIAL        PRIMARY KEY,
    user_id     INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    entry_date  DATE          NOT NULL,
    meal_type   VARCHAR(15)   NOT NULL
                    CHECK (meal_type IN ('mic_dejun','pranz','cina','gustare')),
    food_name   VARCHAR(200)  NOT NULL,
    quantity    NUMERIC(8,2)  CHECK (quantity >= 0),
    unit        VARCHAR(30),
    calories    NUMERIC(8,1)  CHECK (calories >= 0),
    protein_g   NUMERIC(8,1)  CHECK (protein_g >= 0),
    carbs_g     NUMERIC(8,1)  CHECK (carbs_g >= 0),
    fat_g       NUMERIC(8,1)  CHECK (fat_g >= 0),
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_food_entries_user_date ON food_entries(user_id, entry_date DESC);

-- Planuri alimentare (existent, extins)
CREATE TABLE IF NOT EXISTS meal_plans (
    id               SERIAL      PRIMARY KEY,
    user_id          INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name             VARCHAR(200) NOT NULL,
    description      TEXT,
    calories_target  INTEGER     CHECK (calories_target > 0),
    protein_target   DECIMAL(6,1),
    carbs_target     DECIMAL(6,1),
    fat_target       DECIMAL(6,1),
    duration_days    SMALLINT    NOT NULL DEFAULT 7 CHECK (duration_days > 0),
    generated_by     VARCHAR(15) NOT NULL DEFAULT 'AI'
                         CHECK (generated_by IN ('AI','NUTRITIONIST','USER')),
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_meal_plans_upd BEFORE UPDATE ON meal_plans
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TABLE IF NOT EXISTS meals (
    id           SERIAL      PRIMARY KEY,
    plan_id      INTEGER     NOT NULL REFERENCES meal_plans(id) ON DELETE CASCADE,
    food_id      INTEGER     REFERENCES foods(id),
    name         VARCHAR(200) NOT NULL,
    meal_type    VARCHAR(15) NOT NULL
                     CHECK (meal_type IN ('micul_dejun','pranz','cina','gustare')),
    day_number   SMALLINT    NOT NULL CHECK (day_number > 0),
    quantity_g   DECIMAL(7,1),
    calories     INTEGER     CHECK (calories >= 0),
    proteins_g   DECIMAL(6,2),
    carbs_g      DECIMAL(6,2),
    fats_g       DECIMAL(6,2),
    ingredients  TEXT,
    instructions TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Alerte parametri (zahăr, sodiu, mișcare etc.)
CREATE TABLE IF NOT EXISTS health_alerts (
    id          SERIAL      PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_type  VARCHAR(30) NOT NULL
                    CHECK (alert_type IN
                        ('SUGAR_HIGH','SODIUM_HIGH','CALORIES_HIGH',
                         'INACTIVITY','WATER_LOW','SLEEP_LOW',
                         'WEIGHT_CHANGE','CUSTOM')),
    message     TEXT        NOT NULL,
    is_read     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alerts_user ON health_alerts(user_id, is_read);


-- ================================================================
--  BLOC 4 — OBIECTIVE (GOALS)
-- ================================================================

CREATE TABLE IF NOT EXISTS goals (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type         VARCHAR(25) NOT NULL
                     CHECK (type IN (
                         'GREUTATE_TINTA','PASI_ZILNICI',
                         'CALORII_ZILNICE','ZILE_FARA_FUMAT',
                         'ZILE_FARA_ALCOOL','APA_ZILNICA',
                         'ORE_SOMN','CUSTOM')),
    target_value DECIMAL(10,2) NOT NULL,
    unit         VARCHAR(20),
    start_date   DATE        NOT NULL DEFAULT CURRENT_DATE,
    end_date     DATE,
    status       VARCHAR(15) NOT NULL DEFAULT 'ACTIV'
                     CHECK (status IN ('ACTIV','ATINS','ABANDONAT')),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_goals_upd BEFORE UPDATE ON goals
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ================================================================
--  BLOC 5 — MEDICAL
-- ================================================================

-- Alergii & intoleranțe
CREATE TABLE IF NOT EXISTS allergies (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    substance    VARCHAR(100) NOT NULL,
    severity     VARCHAR(10)  CHECK (severity IN ('USOARA','MEDIE','SEVERA')),
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Simptome
CREATE TABLE IF NOT EXISTS symptom_logs (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    log_date     DATE        NOT NULL DEFAULT CURRENT_DATE,
    symptoms     TEXT        NOT NULL,      -- text liber pentru NLP
    severity     SMALLINT    CHECK (severity BETWEEN 1 AND 5),
    body_area    VARCHAR(50),
    ai_suggestion TEXT,                     -- răspuns model NLP
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_symptoms_user ON symptom_logs(user_id, log_date DESC);

-- Medicamente
CREATE TABLE IF NOT EXISTS medications (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name         VARCHAR(150) NOT NULL,
    dosage       VARCHAR(50),
    frequency    VARCHAR(50),       -- ex: "2x pe zi", "la nevoie"
    start_date   DATE,
    end_date     DATE,
    is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
    notes        TEXT,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Remindere medicamente & programări
CREATE TABLE IF NOT EXISTS reminders (
    id            SERIAL      PRIMARY KEY,
    user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type          VARCHAR(20) NOT NULL
                      CHECK (type IN ('MEDICAMENT','PROGRAMARE','HIDRATARE','CUSTOM')),
    title         VARCHAR(150) NOT NULL,
    message       TEXT,
    medication_id INTEGER     REFERENCES medications(id) ON DELETE SET NULL,
    remind_at     TIMESTAMPTZ NOT NULL,
    repeat_rule   VARCHAR(30),  -- 'ZILNIC','SAPTAMANAL','LUNAR' sau cron-like
    is_active     BOOLEAN     NOT NULL DEFAULT TRUE,
    is_sent       BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reminders_user    ON reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_reminders_time    ON reminders(remind_at) WHERE is_sent = FALSE;

-- Directoar medici
CREATE TABLE IF NOT EXISTS doctors (
    id            SERIAL       PRIMARY KEY,
    user_id       INTEGER      UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    full_name     VARCHAR(150) NOT NULL,
    speciality    VARCHAR(100) NOT NULL,
    city          VARCHAR(100),
    address       TEXT,
    phone         VARCHAR(20),
    email         VARCHAR(255),
    is_available  BOOLEAN      NOT NULL DEFAULT TRUE,
    rating        DECIMAL(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
    total_reviews INTEGER      NOT NULL DEFAULT 0,
    bio           TEXT,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_doctors_city        ON doctors(city);
CREATE INDEX IF NOT EXISTS idx_doctors_speciality  ON doctors(speciality);

-- Programări la medic / nutriționist
CREATE TABLE IF NOT EXISTS appointments (
    id                SERIAL      PRIMARY KEY,
    user_id           INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id         INTEGER     REFERENCES doctors(id) ON DELETE SET NULL,
    scheduled_at      TIMESTAMPTZ NOT NULL,
    duration_minutes  SMALLINT    NOT NULL DEFAULT 60 CHECK (duration_minutes > 0),
    type              VARCHAR(20) NOT NULL DEFAULT 'ONLINE'
                          CHECK (type IN ('ONLINE','FIZIC')),
    status            VARCHAR(15) NOT NULL DEFAULT 'PENDING'
                          CHECK (status IN ('PENDING','CONFIRMED','CANCELLED','COMPLETED')),
    meeting_link      VARCHAR(500),
    notes             TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_appt_upd BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE INDEX IF NOT EXISTS idx_appt_user   ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_appt_date   ON appointments(scheduled_at);

-- Rețete medicale (OCR)
CREATE TABLE IF NOT EXISTS prescriptions (
    id            SERIAL      PRIMARY KEY,
    user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url     VARCHAR(500),
    ocr_raw_text  TEXT,           -- textul brut extras prin OCR
    parsed_data   JSONB,          -- medicamentele detectate, structurat
    doctor_name   VARCHAR(150),
    issued_date   DATE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Istoric medical cronologic
CREATE TABLE IF NOT EXISTS medical_records (
    id            SERIAL      PRIMARY KEY,
    user_id       INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date          DATE        NOT NULL DEFAULT CURRENT_DATE,
    type          VARCHAR(30) NOT NULL
                      CHECK (type IN
                          ('DIAGNOSTIC','INVESTIGATIE','INTERVENTIE',
                           'VACCINARE','ALERGIE','ALT')),
    title         VARCHAR(200) NOT NULL,
    description   TEXT,
    doctor_id     INTEGER     REFERENCES doctors(id) ON DELETE SET NULL,
    attachments   JSONB,       -- array URL-uri fișiere atașate
    source        VARCHAR(15) DEFAULT 'MANUAL'
                      CHECK (source IN ('MANUAL','OCR','IMPORT')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_med_records_user ON medical_records(user_id, date DESC);

-- Nutriționiști (profil extins)
CREATE TABLE IF NOT EXISTS nutritionists (
    id                SERIAL      PRIMARY KEY,
    user_id           INTEGER     NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    specialization    VARCHAR(150),
    experience_years  SMALLINT    CHECK (experience_years >= 0),
    bio               TEXT,
    price_per_hour    DECIMAL(8,2) CHECK (price_per_hour >= 0),
    rating            DECIMAL(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
    total_reviews     INTEGER      NOT NULL DEFAULT 0,
    is_available      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_nutrit_upd BEFORE UPDATE ON nutritionists
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();


-- ================================================================
--  BLOC 6 — FORUM
-- ================================================================

-- Categorii / tag-uri
CREATE TABLE IF NOT EXISTS forum_categories (
    id          SERIAL      PRIMARY KEY,
    slug        VARCHAR(50) NOT NULL UNIQUE,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    color       VARCHAR(7),    -- hex culoare #27ae60
    icon        VARCHAR(50),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS forum_tags (
    id         SERIAL      PRIMARY KEY,
    name       VARCHAR(50) NOT NULL UNIQUE,  -- #nutritie, #fitness ...
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Postări
CREATE TABLE IF NOT EXISTS forum_posts (
    id            SERIAL       PRIMARY KEY,
    user_id       INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id   INTEGER      REFERENCES forum_categories(id) ON DELETE SET NULL,
    title         VARCHAR(300) NOT NULL,
    content       TEXT         NOT NULL,
    is_anonymous  BOOLEAN      NOT NULL DEFAULT FALSE,
    is_verified   BOOLEAN      NOT NULL DEFAULT FALSE,  -- marcat de medic/moderator
    verified_by   INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    repost_of     INTEGER      REFERENCES forum_posts(id) ON DELETE SET NULL,
    likes_count   INTEGER      NOT NULL DEFAULT 0,
    comments_count INTEGER     NOT NULL DEFAULT 0,
    reports_count  INTEGER     NOT NULL DEFAULT 0,
    saves_count    INTEGER     NOT NULL DEFAULT 0,
    attachments   JSONB,                                  -- array url-uri fișiere atașate
    status        VARCHAR(15)  NOT NULL DEFAULT 'ACTIV'
                      CHECK (status IN ('ACTIV','RAPORTAT','ASCUNS','STERS')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_posts_upd BEFORE UPDATE ON forum_posts
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE INDEX IF NOT EXISTS idx_posts_user     ON forum_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_category ON forum_posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_fts      ON forum_posts
    USING gin(to_tsvector('romanian', title || ' ' || content));
-- pentru baze de date deja create: adaugă coloana lipsă (no-op dacă există deja)
ALTER TABLE forum_posts ADD COLUMN IF NOT EXISTS attachments JSONB;

-- Post ↔ Tag (many-to-many)
CREATE TABLE IF NOT EXISTS forum_post_tags (
    post_id INTEGER NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
    tag_id  INTEGER NOT NULL REFERENCES forum_tags(id)  ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

-- Comentarii
CREATE TABLE IF NOT EXISTS forum_comments (
    id          SERIAL      PRIMARY KEY,
    post_id     INTEGER     NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id   INTEGER     REFERENCES forum_comments(id) ON DELETE CASCADE,  -- reply
    content     TEXT        NOT NULL,
    is_anonymous BOOLEAN    NOT NULL DEFAULT FALSE,
    is_verified  BOOLEAN    NOT NULL DEFAULT FALSE,
    likes_count  INTEGER    NOT NULL DEFAULT 0,
    status      VARCHAR(15) NOT NULL DEFAULT 'ACTIV'
                    CHECK (status IN ('ACTIV','RAPORTAT','ASCUNS','STERS')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TRIGGER trg_comments_upd BEFORE UPDATE ON forum_comments
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
CREATE INDEX IF NOT EXISTS idx_comments_post ON forum_comments(post_id);

-- Like-uri (posturi + comentarii)
CREATE TABLE IF NOT EXISTS forum_likes (
    id          SERIAL      PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id     INTEGER     REFERENCES forum_posts(id)    ON DELETE CASCADE,
    comment_id  INTEGER     REFERENCES forum_comments(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, post_id),
    UNIQUE (user_id, comment_id),
    CHECK (
        (post_id IS NOT NULL AND comment_id IS NULL) OR
        (post_id IS NULL AND comment_id IS NOT NULL)
    )
);

-- Postări salvate
CREATE TABLE IF NOT EXISTS forum_saves (
    user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id    INTEGER     NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
    saved_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, post_id)
);

-- Raportări
CREATE TABLE IF NOT EXISTS forum_reports (
    id          SERIAL      PRIMARY KEY,
    reporter_id INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    post_id     INTEGER     REFERENCES forum_posts(id)    ON DELETE CASCADE,
    comment_id  INTEGER     REFERENCES forum_comments(id) ON DELETE CASCADE,
    reason      VARCHAR(30) NOT NULL
                    CHECK (reason IN
                        ('SPAM','INFORMATII_GRESITE','CONTINUT_INADECVAT',
                         'HARSAMENT','ALT')),
    details     TEXT,
    status      VARCHAR(15) NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING','REVIEWED','DISMISSED')),
    reviewed_by INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ================================================================
--  BLOC 7 — REALIZĂRI (ACHIEVEMENTS)
-- ================================================================

-- Definiții achievement-uri
CREATE TABLE IF NOT EXISTS achievements (
    id          SERIAL      PRIMARY KEY,
    slug        VARCHAR(50) NOT NULL UNIQUE,  -- '30_zile_fara_alcool'
    title       VARCHAR(100) NOT NULL,
    description TEXT,
    icon        VARCHAR(50),
    category    VARCHAR(20) CHECK (category IN ('FITNESS','NUTRITIE','MEDICAL','FORUM','GENERAL')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Achievement-uri câștigate de utilizatori
CREATE TABLE IF NOT EXISTS user_achievements (
    id             SERIAL      PRIMARY KEY,
    user_id        INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id INTEGER     NOT NULL REFERENCES achievements(id),
    earned_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_shared      BOOLEAN     NOT NULL DEFAULT FALSE,
    shared_at      TIMESTAMPTZ,
    UNIQUE (user_id, achievement_id)
);
CREATE INDEX IF NOT EXISTS idx_ua_user ON user_achievements(user_id);


-- ================================================================
--  BLOC 8 — NOTIFICĂRI
-- ================================================================

CREATE TABLE IF NOT EXISTS notifications (
    id          SERIAL      PRIMARY KEY,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(30) NOT NULL
                    CHECK (type IN (
                        'REMINDER','ALERTA_SANATATE','FORUM_LIKE',
                        'FORUM_COMMENT','ACHIEVEMENT','SFAT_ZILNIC',
                        'REZUMAT_SAPTAMANAL','SYSTEM')),
    title       VARCHAR(200) NOT NULL,
    message     TEXT,
    link        VARCHAR(300),   -- URL intern la care redirecționează
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_user    ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(created_at DESC);


-- ================================================================
--  BLOC 9 — AI & CONSULTAȚII
-- ================================================================

-- Istoricul chat-ului cu AI (existent, extins)
CREATE TABLE IF NOT EXISTS ai_consultations (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_id   VARCHAR(50),     -- grupează mesajele dintr-o conversație
    role         VARCHAR(10) NOT NULL DEFAULT 'user'
                     CHECK (role IN ('user','assistant')),
    message      TEXT        NOT NULL,
    context_type VARCHAR(20) CHECK (context_type IN
                     ('GENERAL','NUTRITIE','SIMPTOME','INTERPRETARE','FITNESS')),
    tokens_used  INTEGER     CHECK (tokens_used >= 0),
    model_used   VARCHAR(50) DEFAULT 'vitalisai-ai',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_user    ON ai_consultations(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_session ON ai_consultations(session_id);


-- ================================================================
--  BLOC 10 — INTEGRĂRI EXTERNE
-- ================================================================

-- Dispozitive conectate (smartwatch, app sănătate)
CREATE TABLE IF NOT EXISTS device_connections (
    id           SERIAL      PRIMARY KEY,
    user_id      INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider     VARCHAR(30) NOT NULL
                     CHECK (provider IN (
                         'FITBIT','GARMIN','SAMSUNG_WATCH',
                         'GOOGLE_FIT','APPLE_HEALTH','MANUAL')),
    access_token  TEXT,
    refresh_token TEXT,
    token_expires TIMESTAMPTZ,
    is_active     BOOLEAN    NOT NULL DEFAULT TRUE,
    last_sync_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Calendar (sincronizare Google / Apple)
CREATE TABLE IF NOT EXISTS calendar_events (
    id              SERIAL      PRIMARY KEY,
    user_id         INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    external_id     VARCHAR(200),    -- ID-ul evenimentului în Google/Apple Calendar
    provider        VARCHAR(15) CHECK (provider IN ('GOOGLE','APPLE','INTERN')),
    title           VARCHAR(300) NOT NULL,
    description     TEXT,
    start_at        TIMESTAMPTZ NOT NULL,
    end_at          TIMESTAMPTZ,
    type            VARCHAR(20) CHECK (type IN
                        ('PROGRAMARE','MEDICAMENT','OBIECTIV','ALT')),
    linked_appt_id  INTEGER     REFERENCES appointments(id) ON DELETE SET NULL,
    synced_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cal_user ON calendar_events(user_id, start_at);


-- ================================================================
--  BLOC 11 — AUDIT
-- ================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
    id          SERIAL      PRIMARY KEY,
    user_id     INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(60) NOT NULL,
    resource    VARCHAR(50),
    resource_id INTEGER,
    ip_address  VARCHAR(45),
    user_agent  VARCHAR(300),
    details     JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_user    ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_action  ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);


-- ================================================================
--  BLOC 12 — CHAT (conversații private și grupuri)
-- ================================================================

CREATE TABLE IF NOT EXISTS conversations (
    id          SERIAL      PRIMARY KEY,
    type        VARCHAR(10) NOT NULL DEFAULT 'direct'
                    CHECK (type IN ('direct','group')),
    name        VARCHAR(100),          -- doar pentru grupuri
    avatar      VARCHAR(300),
    created_by  INTEGER     REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_conv_type ON conversations(type);

CREATE TABLE IF NOT EXISTS conversation_members (
    id              SERIAL      PRIMARY KEY,
    conversation_id INTEGER     NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role            VARCHAR(10) NOT NULL DEFAULT 'member'
                        CHECK (role IN ('admin','member')),
    last_read_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (conversation_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_conv_members_conv ON conversation_members(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conv_members_user ON conversation_members(user_id);

CREATE TABLE IF NOT EXISTS messages (
    id              SERIAL      PRIMARY KEY,
    conversation_id INTEGER     NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content         TEXT        NOT NULL,
    attachment_url  VARCHAR(500),
    attachment_name VARCHAR(255),
    attachment_type VARCHAR(100),
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);


-- ================================================================
--  DATE INIȚIALE (SEED)
-- ================================================================

-- Categorii forum
INSERT INTO forum_categories (slug, name, color) VALUES
    ('nutritie',   'Nutriție',         '#27ae60'),
    ('fitness',    'Fitness',          '#2980b9'),
    ('medical',    'Medical',          '#e74c3c'),
    ('anxietate',  'Anxietate & Stres','#9b59b6'),
    ('retete',     'Rețete sănătoase', '#f39c12'),
    ('general',    'General',          '#7f8c8d')
ON CONFLICT (slug) DO NOTHING;

-- Tag-uri forum
INSERT INTO forum_tags (name) VALUES
    ('#nutritie'),('#fitness'),('#anxietate'),
    ('#retete'),('#slabire'),('#masa_musculara'),
    ('#diabet'),('#hipertensiune'),('#veganism'),
    ('#meditatie'),('#somn'),('#hidratare')
ON CONFLICT (name) DO NOTHING;

-- Achievement-uri predefinite
INSERT INTO achievements (slug, title, description, category) VALUES
    ('30_zile_fara_alcool',   '30 zile fără alcool',    'Ai evitat alcoolul 30 de zile la rând!',      'GENERAL'),
    ('30_zile_fara_fumat',    '30 zile fără fumat',     'Ai renunțat la fumat timp de 30 de zile!',    'GENERAL'),
    ('10000_pasi',            '10.000 de pași',         'Ai atins 10.000 de pași într-o zi!',           'FITNESS'),
    ('greutate_atinsa',       'Obiectiv atins!',        'Ai atins greutatea dorită. Felicitări!',       'NUTRITIE'),
    ('7_zile_jurnal',         'O săptămână de jurnal',  'Ai completat jurnalul 7 zile consecutiv.',    'GENERAL'),
    ('prima_reteta',          'Prima rețetă',           'Ai publicat prima ta rețetă pe forum.',        'FORUM'),
    ('100_pasi_apa',          'Hidratare perfectă',     'Ai băut 2L de apă 7 zile la rând.',           'NUTRITIE'),
    ('somn_regulat',          'Somn regulat',           'Ai dormit 7-9h timp de 5 zile consecutiv.',  'GENERAL')
ON CONFLICT (slug) DO NOTHING;

-- Admin demo (parola: Admin1234!)
INSERT INTO users (full_name, email, password_hash, role, is_verified) VALUES
    ('Alexia Petrache', 'admin@vitalisai.ro',
     '$2b$12$FwV8RAGguZBIobMfDHFhVONvYVWXm6N0Uc6mzOuaY9qUaIKzg3sEq',
     'ADMIN', TRUE)
ON CONFLICT (email) DO NOTHING;

-- Preferințe și confidențialitate pentru admin
INSERT INTO user_preferences (user_id) VALUES (
    (SELECT id FROM users WHERE email = 'admin@vitalisai.ro')
) ON CONFLICT (user_id) DO NOTHING;

INSERT INTO privacy_settings (user_id) VALUES (
    (SELECT id FROM users WHERE email = 'admin@vitalisai.ro')
) ON CONFLICT (user_id) DO NOTHING;


-- ================================================================
--  VERIFICARE FINALĂ
-- ================================================================
SELECT
    table_name  AS "Tabel",
    (SELECT COUNT(*) FROM information_schema.columns c
     WHERE c.table_name = t.table_name
       AND c.table_schema = 'public') AS "Coloane"
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_type   = 'BASE TABLE'
ORDER BY table_name;
