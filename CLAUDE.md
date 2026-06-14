# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

VitalisAI is a Romanian-language health and nutrition web platform built as a university thesis project. Users track food intake, physical activity, goals, and progress; an admin panel manages accounts. The app is designed to eventually integrate AI-driven meal plans and medical consultations.

## Commands

```bash
npm start          # production (node server.js)
npm run dev        # dev with auto-restart (nodemon)
```

Server runs at `http://localhost:3000`. No test suite exists yet.

To apply the database schema for the first time, open `database/data_base.sql` in pgAdmin (Query Tool → F5) against a pre-created `vitalisai` database. The file is idempotent (`CREATE TABLE IF NOT EXISTS`, `INSERT ... ON CONFLICT DO NOTHING`).

Health check: `GET /api/health` — confirms DB connection and verifies key tables exist.

## Architecture

### Backend (`server.js` + `db.js`)

Everything lives in a single monolithic `server.js`. There are no separate route files or controllers. `db.js` exports a `pg.Pool` instance used throughout via `await db.query(...)`.

Auth flow: JWT issued at login/register, verified by the `autentificat` middleware on protected routes. Admin-only routes also pass through `esteAdmin`. The JWT payload is stored on `req.utilizator` (`{ id, email, role }`).

All significant actions write to the `audit_logs` table via the `logAudit()` helper.

The `PUB(f)` helper resolves paths inside `public/` and is used by all HTML-serving routes.

### Frontend (`public/`)

HTML + vanilla JS — no framework. Styling is Tailwind, compiled with a real build step (not the Play CDN): source in `src/tailwind.css`, config in `tailwind.config.js` (custom `primary`/`primary-dark` colors, `bricolage`/`inter` fonts), output to `public/css/tailwind.css` which every page links. Run `npm run build:css` after changing markup/classes, or `npm run watch:css` while developing. Page-specific component styling lives in inline `<style>` blocks. There is no dark mode. The shared JS file is `public/js/shared.js` (auth guard, logout, toast, admin-link).

Page scripts are inline `<script>` blocks at the bottom of each HTML file. They call the backend API using `fetch`, read/write JWT from `localStorage`.

External CDN deps loaded from jsDelivr: Swiper 11 (hero carousel). Google Fonts: Bricolage Grotesque + Inter.

### Database (`database/data_base.sql`)

PostgreSQL. Schema is split into 11 logical blocks:
1. Users and auth (`users`, `physical_profiles`, `user_preferences`, `privacy_settings`, `oauth_connections`, `data_requests`)
2. Daily logs (`mood_journal`, `sleep_logs`, `activity_logs`, `progress_logs`, `weekly_summaries`)
3. Nutrition (`foods`, `food_diary`, `food_entries`, `meal_plans`, `meals`, `health_alerts`)
4. Goals (`goals`)
5. Medical (`allergies`, `symptom_logs`, `medications`, `reminders`, `doctors`, `appointments`, `prescriptions`, `medical_records`, `nutritionists`)
6. Forum (`forum_categories`, `forum_tags`, `forum_posts`, `forum_post_tags`, `forum_comments`, `forum_likes`, `forum_saves`, `forum_reports`)
7. Achievements (`achievements`, `user_achievements`)
8. Notifications (`notifications`)
9. AI consultations (`ai_consultations`)
10. External integrations (`device_connections`, `calendar_events`)
11. Audit (`audit_logs`)

`physical_profiles.bmi` is a PostgreSQL generated column (computed from `weight_kg` and `height_cm`). The `fn_set_updated_at()` trigger function keeps `updated_at` in sync automatically.

The `food_entries` table (free-text food log) is separate from `food_diary` (which references the structured `foods` table). The active food journal feature uses `food_entries`.

Caloric goal calculation (in `GET /api/food-journal`): Mifflin-St Jeor BMR → multiply by activity factor → add goal-based offset (`slabire: -500 kcal`, `masa_musculara: +300 kcal`, etc.).

### Env vars (`.env`)

| Var | Purpose |
|---|---|
| `PORT` | HTTP port (default 3000) |
| `JWT_SECRET` | Signing key — must be changed in production |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `DB_HOST/PORT/NAME/USER/PASSWORD` | PostgreSQL credentials |
| `NODE_ENV` | Controls CORS origin and error verbosity |

## Code conventions

- Backend variable and function names are in Romanian (e.g., `autentificat`, `semneazaToken`, `esteAdmin`, `req.utilizator`). Keep this consistent when adding new routes.
- All API responses use Romanian keys (`succes`, `eroare`, `mesaj`, `utilizator`). Don't switch to English keys.
- Validation is done with `express-validator` — always check `validationResult(req)` before touching the DB.
- Use parameterized queries (`$1`, `$2`, ...) for all DB calls. Never string-interpolate user input into SQL.
- New protected routes should chain `autentificat` (and `esteAdmin` if admin-only) as middleware before the async handler.
- Log audit events via `logAudit()` for any action that mutates user or account data.

## Rules

- keep comments short and natural — one line max, mostly lowercase, no em dashes or formal punctuation
- only comment the "why", not the "what" — if the code is readable, skip the comment entirely
- don't add abstractions or helpers unless the same logic appears three or more times
- don't create new files for routes or controllers — extend `server.js` unless the file grows unwieldy
