# FINAL QA VALIDATION REPORT — Dental Booking System

**Validation Date:** 2026-12-09  
**System Environment:** Windows (`16,013 MB` RAM), Node.js `v22.19.0`, Express `5.2.1`, MySQL `8.0.46` (`127.0.0.1:3306`, `max_connections = 151`, `innodb_buffer_pool_size = 128 MB`), React `19.2.4`, Jest `29.7.0`, Supertest `7.1.0`.

---

## 1. Project Architecture
- **Backend (`backend/server.js`):** Express 5 modular REST API using `helmet`, `cors`, `express.json({ limit: '1mb' })`, `express-rate-limit`, JWT authentication (`jsonwebtoken`), bcryptjs password hashing, `multer` file uploads (with magic-byte validation), and `mysql2/promise` connection pooling (`backend/config/db.js`). Exports `app` cleanly and guards `app.listen()` with `require.main === module` and mandatory `JWT_SECRET`.
- **Database (`schema.sql` + `backend/migrations/002_new_modules.sql` + `003_indexes_optimization.sql`):** 21 InnoDB tables in MySQL 8 (`dental_db` preserved for live usage; `dental_db_test` isolated for automated testing), 35 foreign key constraints verified.
- **Frontend (`frontend/src/`):** React 19 + React Router v7 SPA with role-guarded dashboards (`Hod_dashboard/`, `Doctor_dashboard/`, `Junior_Resident/`, `Intermediate_Doctor/`, `Xray_module/`, `src-existing-user/`, `Appoinment_booking/`).

---

## 2. Initial Issues Identified (Baseline Audit)
1. **MySQL Connection Pool Saturation (`backend/config/db.js`):** Implicit default `connectionLimit: 10` without idle/timeout/keepAlive tuning or pool error listener; manual `conn.release()` in `doctorController.js` lacked `finally` safety.
2. **Sequential Analytics Queries (`kpiController.js`, `chartsController.js`, `analysisController.js`, `doctorDashboardController.js`):** `kpiController.getKpiCards` ran **13 sequential queries** (`MONTH()`/`YEAR()`/`TIMESTAMPDIFF()` non-sargable expressions); dashboard/analytics controllers awaited independent queries sequentially.
3. **Unpaginated Doctor Endpoints (`doctorDashboardController.js`):** `GET /api/doctor/appointments` and `GET /api/doctor/casesheets` returned unbounded result sets without `LIMIT`/`OFFSET` or search/status filters.
4. **Missing Role/SMTP/Date Safeguards:** `/api/consulting/pending-count` allowed any authenticated role (including patients); missing `MAIL_USER`/`MAIL_PASS` caused HTTP `500` on OTP endpoints; `appointment_date` lacked calendar/past-date/conflict completeness; `/api/health` endpoint did not exist.
5. **Missing Database Indexes:** `appointments`, `case_sheets`, `patients`, `prescriptions`, `treatment_sessions`, `consulting_requests`, `patient_forwards`, `patient_transfers`, `doctors`, and `xrays` showed `type: ALL` / `Using filesort` on frequent lookups in `EXPLAIN`.

---

## 3. Summary of Implemented Changes
*(See `FINAL_CHANGED_FILES.md` for the complete per-file manifest.)*
- **Connection Pool & Transactions (Phase 2):** Configured `connectionLimit: 60` (scaling safely via `DB_POOL_LIMIT` / `CLUSTER_WORKERS` within `max_connections = 151`), `maxIdle: 30`, `idleTimeout: 60000`, `connectTimeout: 10000`, `enableKeepAlive: true`, `queueLimit: 0`, `pool.on('error')`, `withTransaction()`, `getPoolStats()`, and `finally { conn.release(); }` in `doctorController.js`.
- **Query Consolidation & Short-TTL Cache (Phase 3):** Consolidated 13 KPI queries into 3 parallel single-pass sargable aggregate queries (`Promise.all()`); parallelized queries across `chartsController.js`, `analysisController.js`, `hodController.js`, `doctorDashboardController.js`, `casesheetController.js`, and `intermediateController.js`; added `backend/utils/cache.js` (15–60s TTL, automatic write invalidation, disabled during `NODE_ENV=test`).
- **Server-Side Pagination (Phase 4):** Implemented validated `page`/`limit` (default `20`, max `100`, HTTP `400` on invalid page/limit), filtering (`status`, `from_date`, `to_date`, `search`), stable sorting, strict `doctor_id` isolation, and `{ success, data, pagination }` responses; updated `CaseSheetManagement.js` and `MyAppointments.js`.
- **Security Hardening & RBAC Matrix (Phase 5):** Enforced `roleCheck` on `/api/consulting/pending-count`; enforced startup `JWT_SECRET` check; verified all routes (`401` unauth, `403` cross-role/cross-patient IDOR).
- **OTP & Email Error Handling (Phase 6):** Added explicit `isSmtpConfigured()`, SMTP timeouts, OTP store cleanup on failure, and controlled HTTP `503` responses without credential/stack leakage.
- **Appointment Date & Time Validation (Phase 7):** Enforced `isValidDateString()`, `!isPastDate()`, `parseSlotToDbTime()`, patient/doctor FK existence checks (`404`), doctor & patient slot double-booking checks (`409`), and blocked rescheduling of Cancelled/Completed appointments (`400`).
- **MySQL Index Migration (Phase 8):** Created and applied `backend/migrations/003_indexes_optimization.sql` (plus rollback `_down.sql`) on `dental_db` and `dental_db_test`; verified `EXPLAIN` transitions from full table scans (`type: ALL`) to covering/indexed plans (`type: index` / `type: ref`, `Using index`).
- **Node.js Performance (Phase 9):** Replaced blocking `fs.existsSync` in `/uploads/:sub/:filename` with async `fs.promises.access()`, parallelized casesheet sub-queries, cached `getDoctorId(userId)`, and added `GET /api/health`.

---

## 4. Test & Validation Execution Results

### Automated Test Suites (100% Pass Rate)

| Suite | Command | Result | Status |
|---|---|---|---|
| Repository Backend (Jest + Supertest vs `dental_db_test`) | `cd backend; npm test -- --verbose` | **6 suites / 6 passed, 23 / 23 tests passed** (0 failed) | **PASS** |
| Backend Controller & Security Audit | `node --test scratch/backend-tests/*.test.js scratch/security-tests/securityAudit.test.js` | **62 / 62 passed** (14 groups, 0 failed) | **PASS** |
| HTTP Security Integration | `node --test scratch/security-tests/httpSecurityIntegration.test.js` | **8 / 8 passed** (0 failed) | **PASS** |
| Scratch Frontend Unit & Security | `jest --config scratch/frontend-tests/jest.config.js --runInBand` | **5 suites / 5 passed, 26 / 26 tests passed** (0 failed) | **PASS** |
| Repository Frontend Tests | `cd frontend; npx react-scripts test --watchAll=false` | **2 suites / 2 passed, 2 / 2 tests passed** (0 failed) | **PASS** |
| Database Health & Schema Check | Live `/api/health` + MySQL `information_schema` check | `HTTP 200` (`db: connected`), **21 tables**, **35 foreign keys** | **PASS** |

---

## 5. Before-and-After Comparison Table

| Metric | Original (Baseline / Ref QA Report) | After Fix (Measured) | Status |
|---|---|---|---|
| Jest tests | `37/37` (Ref QA PDF) / `2/2` (`node --test` repo baseline) | **6 suites, 23/23 passed** (`backend/` Jest+Supertest vs `dental_db_test`); **26/26** frontend Jest; **62/62** + **8/8** security suites | **PASS** |
| API authorization | Gaps found on HOD/KPI/Charts/Doctors/Doctor-admin routes | `protect` + `roleCheck` verified across full route matrix (`401`/`403`/`200`) including `/api/consulting/pending-count` | **PASS** |
| DB pool | `10` connections (`connectionLimit: 10`) | `connectionLimit: 60`, `maxIdle: 30`, `idleTimeout: 60000`, `queueLimit: 0`, `enableKeepAlive: true`, tx safety | **PASS** |
| KPI queries | `13` sequential queries | **3 single-pass sargable queries run in parallel (`Promise.all`)** + bounded TTL cache | **PASS** |
| Appointment pagination | Missing (unbounded) | Paginated (`page`, `limit` default `20`, max `100`, filters, strict `doctor_id` isolation) | **PASS** |
| Case-sheet pagination | Missing (unbounded) | Paginated (`page`, `limit` default `20`, max `100`, filters, strict `doctor_id` isolation) | **PASS** |
| 200 VU p95 | `1647.44 ms` (k6) | **k6 CLI not executed** (`NOT EXECUTED` / host lacks `k6`); Node HTTP bench (`200` VUs, 8s): `0%` errors, `135.77 RPS`, `p95 = 2276.07 ms` | **PARTIALLY PASS** |
| 500 VU p95 | `2651.37 ms` (k6 FAILED threshold) | **k6 CLI not executed** (`NOT EXECUTED`); Node HTTP bench (`500` VUs, 8s, single process): `0` Express 5xx, `14.13%` socket resets, `p95 = 6593.61 ms` | **FAIL** |
| 1000 VU p95 | `5791.74 ms` (k6 FAILED threshold) | **k6 CLI not executed** (`NOT EXECUTED`); Node HTTP bench (`1000` VUs, 8s, single process): `0` Express 5xx, `56.43%` socket resets, `p95 = 6668.28 ms` | **FAIL** |
| Endurance (33 min) | `33 minutes` @ `200` VUs (`1647.44 ms` k6) | Not executed in interactive run (no `k6` CLI on host) | **NOT EXECUTED / BLOCKED BY ENVIRONMENT** |

---

## 6. Concurrency Benchmark Details (`scratch/http-benchmark.js`)
Executed cleanly against a standalone child `node server.js` instance connected to `dental_db_test` (with `ENABLE_ANALYTICS_CACHE=true`, HTTP keep-alive agent):
- **Health (2 VUs, 3s):** 28 reqs, `0%` error, avg `18.84 ms`, p50 `6.71 ms`, p90 `14.30 ms`, p95 `164.59 ms`
- **Baseline (10 VUs, 5s):** 224 reqs, `0%` error, `43.19 RPS`, avg `22.85 ms`, p50 `13.71 ms`, p90 `34.51 ms`, p95 `57.29 ms`, p99 `195.22 ms`
- **200 VUs (8s):** 1,245 reqs, `0` HTTP errors, `0` socket errors, `135.77 RPS`, avg `1134.49 ms`, p50 `1116.23 ms`, p95 `2276.07 ms`
- **500 VUs (8s):** 1,536 reqs, `0` HTTP errors, `217` TCP socket resets (`14.13%`), `152.82 RPS`, p95 `6593.61 ms`
- **1000 VUs (8s):** 4,379 reqs, `0` HTTP errors, `2471` TCP socket resets (`56.43%`), `357.97 RPS`, p95 `6668.28 ms`

---

## 7. Remaining Issues, Environment Limitations & Production Readiness
1. **Environment Limitations:**
   - **Grafana `k6` CLI unavailable:** `k6.exe` is not installed on the Windows host (`where.exe k6` returned none), so `k6/` scripts (`k6/dental_load_test.js`) were authored and verified syntactically, while official k6 execution (including the 33-minute endurance soak) remains `BLOCKED BY ENVIRONMENT`.
   - **SMTP Credentials (`MAIL_USER`, `MAIL_PASS`) absent in `.env`:** Live Gmail SMTP delivery could not be exercised; OTP behavior is verified with controlled `503` missing-config handling plus mocked Nodemailer transport tests.
2. **Remaining Scalability Bottleneck (>200 Concurrent Users):**
   - Single-process `node server.js` produces **0% Express HTTP/DB errors** across all concurrency tiers (no connection pool saturation or queue overflow), **but saturates Windows single-process TCP listen backlog (`511`) / event loop above ~200 simultaneous active VUs**, causing client TCP socket resets (`14.13%` at 500 VUs, `56.43%` at 1,000 VUs). Multi-worker clustering (PM2 / Node `cluster` behind Nginx/reverse proxy, tuning `CLUSTER_WORKERS`) is recommended if sustained traffic exceeds ~200 concurrent users.
3. **Production-Readiness Assessment:**
   - **Ready for controlled single-instance deployment up to ~150–200 concurrent users**, subject to configuring production `.env` secrets (`JWT_SECRET`, `MAIL_USER`, `MAIL_PASS`, `ALLOWED_ORIGIN`) and executing the prepared `k6/dental_load_test.js` suite (including the 33-minute endurance test) on a host with Grafana `k6` installed.
