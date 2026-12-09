# Final Changed Files — Dental Booking System

Complete manifest of all modified, created, and deleted files across the complete remediation, optimization, security hardening, and functional bug-fixing phases.

---

## Modified Files

### Backend
- **`backend/config/db.js`**
  - Resolved `backend/.env` explicitly relative to `config/db.js`, tuned `mysql2` pool (`connectionLimit: 60` scaled cleanly against `CLUSTER_WORKERS` under `max_connections = 151`, `maxIdle: 30`, `idleTimeout: 60000`, `queueLimit: 0`, `connectTimeout: 10000`, `enableKeepAlive: true`), added `pool.on('error')`, `withTransaction()`, and `getPoolStats()`.
- **`backend/server.js`**
  - Resolved `backend/.env` explicitly via `path.join(__dirname, '.env')`, added startup validation (`JWT_SECRET`, `DB_NAME`, `DB_USER`) and `SELECT 1` DB connectivity verification before listening.
  - Added `GET /api/health` with live DB ping & pool stats.
  - Enforced `roleCheck` on all protected mounts, replaced sync `fs.existsSync` in `/uploads/:sub/:filename` with async `fs.promises.access()`, enforced `status NOT IN ('Cancelled', 'No Show')` in `GET /api/appointments/by-date`, wrapped `PUT /api/appointments/:id/reschedule` inside a locked transaction (`FOR UPDATE`), and normalized error diagnostics via `formatDbError`.
- **`backend/routes/authRoutes.js`**
  - Added dedicated `express-rate-limit` limiters (`otpSendLimiter`, `otpVerifyLimiter`) for OTP endpoints and registered `POST /api/auth/setup-password` for first-time staff credential setup.
- **`backend/routes/consultingRoutes.js`**
  - Restricted `GET /api/consulting/pending-count` with `roleCheck('intermediate_op', 'junior_resident', 'doctor', 'hod')`.
- **`backend/controllers/resetController.js`**
  - Replaced in-memory `Map` OTP storage with persistent MySQL `otp_verifications` (`otpService.js`), added resend & attempt limits, bound OTPs to `signup`/`reset` purpose returning short-lived signed `otpVerificationToken`, handled missing/unavailable SMTP safely with HTTP `503`, and implemented `setupStaffPassword()`.
- **`backend/controllers/patientPublicController.js`**
  - Replaced in-memory OTP stores with MySQL-backed `otp_verifications` (`patient_reset`, `profile_update`); enforced single-use signed `otpVerificationToken` (`purpose: 'signup'`) on `POST /api/patients/register`.
  - Wrapped `bookAppointment` in a locked transaction (`withTransaction` + `FOR UPDATE` on `patients`, `doctors`, and active slot checks `status NOT IN ('Cancelled', 'No Show')`) preventing race-condition double-booking; used strict date/past-date/time validation (`parseAppointmentTime`, `isValidDateString`, `isPastDate`) and invalidated analytics caches.
- **`backend/controllers/doctorController.js`**
  - Coerced all optional SQL bind parameters (`phone_secondary`, `designation`, `department_id`, `specialization`, `role_title`, `experience`) to `null` instead of `undefined` and validated `department_id`.
  - Removed hardcoded password `'12345'` and removed returning any plaintext temporary password in API responses; provisioned single-use cryptographically random SHA-256-hashed tokens in `staff_setup_tokens` (valid 24h) and optional SMTP setup link; wrapped `conn.release()` in `try / finally`.
- **`backend/controllers/chartsController.js`**
  - Consolidated `getPatientDistribution` and `getReferralStatus` into single-pass sargable aggregate queries, implemented real SQL aggregation in `getTreatmentType()` grouping `case_sheet_page3.treatment_plan` (`[{ name, value }]`), and added bounded short-TTL caching.
- **`backend/controllers/juniorController.js`**
  - Updated `completeCasesheet()` to validate `next_visit_date` (`YYYY-MM-DD`, not past) and use `INSERT INTO case_sheet_page3 (case_sheet_id, next_visit_date) VALUES (?, ?) ON DUPLICATE KEY UPDATE next_visit_date = VALUES(next_visit_date)` instead of a plain `UPDATE`.
- **`backend/controllers/kpiController.js`**, **`analysisController.js`**, **`doctorDashboardController.js`**, **`hodController.js`**, **`casesheetController.js`**, **`intermediateController.js`**
  - Consolidated 13 sequential KPI queries into 3 parallel sargable aggregates, parallelized independent dashboard/casesheet queries via `Promise.all()`, added `doctor_id`-isolated server-side pagination + filters to `/api/doctor/appointments` and `/api/doctor/casesheets`, and added write-invalidated short-TTL caching.
- **`backend/utils/timeUtils.js`**
  - Implemented and exported `parseAppointmentTime(raw)` (supporting `12h` en-dash/ASCII hyphen slots, `09:00 AM`, `14:30`, `14:30:00`, never returning `NaN:undefined:00`), `isValidDateString`, `getTodayLocalDate`, and `isPastDate`.
- **`backend/utils/mailer.js`**
  - Added `isSmtpConfigured()`, connection/socket timeouts, removed `rejectUnauthorized: false`, and returned normalized `503` errors on unconfigured/unavailable SMTP.
- **`backend/services/uploadService.js`**
  - Updated `fileUrl()` to support configurable `PUBLIC_BASE_URL` / `PUBLIC_API_URL` or portable relative `/uploads/...` paths (used by `getPublicUrl()` in `utils/uploadService.js` and `routes/xrays.js`).
- **`backend/package.json`**
  - Added `jest@^29.7.0` and `supertest@^7.1.0` devDependencies and set `"test": "jest --runInBand --forceExit"`.

### Frontend & Documentation
- **`frontend/src/Routers/AppRouter.js`**
  - Enforced strict JWT payload role + expiry checks (no `localStorage.userRole` bypass) and implemented `React.lazy()` + `Suspense` + `RouteErrorBoundary` code splitting across HOD, Doctor, Junior Resident, Intermediate OP, and X-Ray dashboards (reducing `main` gzipped bundle from `537.31 kB` to `140.49 kB`).
- **`frontend/src/Login_Signup/Signup.js` & `frontend/src/Login_Signup/Main_login_signup.js`**
  - Passed `purpose: 'signup'` to `/api/auth/verify-otp` and forwarded `otpVerificationToken` to `POST /api/patients/register`.
- **`frontend/src/Doctor_dashboard/casesheet_management/CaseSheetManagement.js` & `MyAppointments.js`**
  - Consumed paginated `/doctor/casesheets` (`page`, `limit=20`) with pagination controls and bounded `/doctor/appointments?limit=100`.
- **`frontend/src/App.test.js` & `frontend/src/src-existing-user/App.test.js`**
  - Replaced CRA placeholder tests with real component UI, validation, error state, and role-routing tests.
- **`README.md`**
  - Replaced obsolete `json-server` (`3001-3003`) mock instructions and removed the stray credential string on line 115; documented Express 5 + MySQL 8 + React 19 setup, migrations, `.env`, and test/build commands.

---

## Added Files
- **`backend/.env.example`**: Sanitized environment template containing all required DB/JWT/CORS and optional SMTP variables.
- **`backend/utils/errorHelper.js`**: `formatDbError(err)` helper safely unpacking Node `AggregateError` and MySQL errors.
- **`backend/utils/otpService.js`**: Persistent MySQL HMAC-hashed OTP storage, expiry/attempt/resend limiting, and signed single-use verification tokens.
- **`backend/utils/cache.js`**: Bounded in-memory analytics & doctor-ID TTL cache with prefix invalidation.
- **`backend/migrations/003_indexes_optimization.sql` & `003_indexes_optimization_down.sql`**: Idempotent performance indexes + rollback script.
- **`backend/migrations/004_otp_and_staff_tokens.sql`**: Persistent `otp_verifications` and `staff_setup_tokens` schema migration.
- **`backend/tests/helpers/testDb.js`** & **`backend/tests/{00-core-unit,database.integration,01-auth,02-patients-and-appointments,03-doctors-and-analytics,04-clinical-workflows}.test.js`**: Full Jest + Supertest unit, integration, DB, security, and concurrency suites (`25` tests across `6` suites).
- **`k6/dental_load_test.js` & `k6/README.md`**: Grafana k6 load/stress/spike/endurance suite.
- **`PROJECT_AUDIT.md`**, **`FINAL_QA_VALIDATION_REPORT.md`**, **`FINAL_FUNCTIONAL_VALIDATION_REPORT.md`**, **`FINAL_FUNCTIONAL_TEST_RESULTS.md`**, **`FINAL_CHANGED_FILES.md`**.

---

## Deleted Files
- **`frontend/src/Doctor_module/Prescription.js`**, **`Prescription.css`**, **`pdf.css`** (orphaned legacy `http://localhost:3001` mock files with zero active imports or routes).
- **`backend/tests/core.test.js`** (replaced by `backend/tests/00-core-unit.test.js` in Jest).
