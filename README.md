# VitalisAI

An AI-powered health and nutrition platform, built as my bachelor's thesis project.

VitalisAI brings nutrition, physical activity and health data together in one web app. Users log meals and track calories and macros against a personalised daily target. They can monitor workouts and body progress, keep medical records, and ask an AI assistant for nutrition advice based on their profile. A community forum and private or group chat let users connect with each other.

> The user interface is in Romanian.

## Features

- **Authentication and roles:** registration and login with JWT, bcrypt password hashing, and an admin role.
- **AI nutrition assistant:** uses the OpenAI API and personalises answers with the user's profile and conversation history. Rate limits and a daily limit per user keep API costs under control.
- **Food journal:** meals with calories and macronutrients. The daily calorie target is calculated with the Mifflin-St Jeor / TDEE formula and shown in charts.
- **Physical activity and progress:** activity log, weekly summaries, and weight and measurement tracking with Chart.js.
- **Medical module:** medical records, vital signs and doctor appointments.
- **Community forum:** categories, posts, comments, likes and image uploads.
- **Messaging:** one-to-one and group conversations.
- **Admin dashboard:** platform statistics, user management and audit logs.
- **Security:** Helmet with a Content Security Policy, rate limiting, input validation, XSS sanitisation, parameterised SQL queries and CORS.

## Tech stack

| Layer    | Technologies |
|----------|--------------|
| Backend  | Node.js, Express.js, REST API |
| Database | PostgreSQL (`pg`) |
| Frontend | HTML5, JavaScript (ES6+), Tailwind CSS, Chart.js, Bootstrap Icons |
| AI       | OpenAI API (GPT-4o-mini) |
| Security | JWT, bcrypt, Helmet, express-rate-limit, express-validator, sanitize-html |
| Other    | Multer, dotenv, Nodemon |

## Architecture

![Architecture](diagrame/arhitectura.png)

Database schema: [diagrame/baza_de_date.png](diagrame/baza_de_date.png)

## Getting started

**Requirements:** Node.js 18 or newer, and PostgreSQL.

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env      # then fill in your values

# 3. Create the database and schema
createdb vitalisai
psql -d vitalisai -f database/data_base.sql

# 4. (Optional) Load demo data
node database/seed_demo.js

# 5. Start the server
npm run dev               # or: npm start
```

The app runs at `http://localhost:3000`.

The AI assistant needs an `OPENAI_API_KEY`. Without one, the rest of the app still works.

## Project structure

```
server.js          Express server and REST API
db.js              PostgreSQL connection pool
database/          SQL schema and demo seed script
public/            Frontend (HTML pages, JS, CSS, assets)
src/tailwind.css   Tailwind source
diagrame/          Architecture and database diagrams
```
