# Dental Booking System

Full-stack dental hospital and clinic management system built with React 19, Node.js / Express 5, and MySQL 8.

## Architecture

```
dental-booking-system-main/
├── backend/              # Express 5 REST API, JWT auth, RBAC, MySQL2 pool
│   ├── config/db.js      # MySQL connection pool & transaction helper
│   ├── controllers/      # Business logic for auth, patients, doctors, casesheets, analytics
│   ├── middleware/       # JWT verification & roleCheck authorization
│   ├── migrations/       # Idempotent SQL schema & performance index migrations
│   ├── routes/           # Express route definitions
│   ├── services/         # File upload & storage helpers
│   ├── tests/            # Jest + Supertest unit and DB integration suites
│   └── utils/            # Time/date validation, password policy, OTP persistence, mailer, cache
├── frontend/             # React 19 + React Router v7 SPA
│   └── src/              # Role-based dashboards (HOD, Doctor, Junior, Intermediate, X-Ray, Patient)
├── k6/                   # Grafana k6 load/stress/spike/endurance scripts
└── schema.sql            # Core MySQL 8 schema (21 base tables)
```

## Database Setup (MySQL 8)

1. Import the schema and apply migrations:
   ```bash
   mysql -u root -p < schema.sql
   mysql -u root -p dental_db < backend/migrations/002_new_modules.sql
   mysql -u root -p dental_db < backend/migrations/003_indexes_optimization.sql
   mysql -u root -p dental_db < backend/migrations/004_otp_and_staff_tokens.sql
   ```

## Backend Setup & Commands

1. Copy the template and configure environment variables:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Required variables: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `PORT`, `ALLOWED_ORIGIN`.
   Optional SMTP variables (for OTP delivery & staff setup links): `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`.
2. Install dependencies, run tests, and start the server:
   ```bash
   cd backend
   npm install
   npm test
   npm start
   ```
   API runs on `http://localhost:5000` (health check: `GET /api/health`).

## Frontend Setup & Commands

```bash
cd frontend
npm install
npm test -- --watchAll=false
npm run build
npm start
```

Runs on `http://localhost:3000`.
