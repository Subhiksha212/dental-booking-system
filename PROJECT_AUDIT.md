# PROJECT AUDIT — Dental Booking System

**Audit Date:** 2026-12-09  
**Workspace:** `c:\Users\HP\Downloads\dental-booking-system-main\dental-booking-system-main`  
**Observed Environment:** Node.js `v22.19.0`, Express `5.2.1`, MySQL `8.0.46` (`127.0.0.1:3306`, `max_connections = 151`, `innodb_buffer_pool_size = 128 MB`), React `19.2.4`, Host RAM `16,013 MB`.  
*(Note: No pre-existing k6 scripts or `k6` CLI binary are present in the repository or host; `jest@^29.7.0` and `supertest@^7.1.0` were added to `backend/` devDependencies to establish the API & DB integration suite against isolated database `dental_db_test`.)*

---

## 1. Existing Architecture

### Backend (`backend/`)
- **Entry Point:** `backend/server.js` (Express 5 + `helmet` + `cors` + `express.json({ limit: '1mb' })` + `express-rate-limit`). Exports `app`; binds `PORT` (`5000`) when `require.main === module`.
- **Database Pool:** `backend/config/db.js` (`mysql2/promise` pool).
- **Middleware:** `backend/middleware/authMiddleware.js` (`protect`, `protectFile`, `roleCheck`).
- **Utilities & Services:** `utils/mailer.js`, `utils/passwordPolicy.js`, `utils/timeUtils.js`, `utils/ownership.js`, `services/uploadService.js`, `utils/uploadService.js`.
- **Route Modules (16):** `authRoutes.js`, `patientPublicRoutes.js`, `doctorRoutes.js`, `kpiRoutes.js`, `analysisRoutes.js`, `chartsRoutes.js`, `doctorDashboardRoutes.js`, `hodRoutes.js`, `casesheetRoutes.js`, `prescriptionRoutes.js`, `uploadRoutes.js`, `xrays.js`, `treatmentRoutes.js`, `consultingRoutes.js`, `juniorRoutes.js`, `intermediateRoutes.js`.
- **Controllers (16):** Corresponding controllers in `backend/controllers/`.
- **Database Schema (21 tables):** `schema.sql` + `backend/migrations/002_new_modules.sql`.

### Frontend (`frontend/src/`)
- **Routing & API Client:** `Routers/AppRouter.js` (role guards decoded from JWT `authToken`), `utils/api.js` (`API_ORIGIN`, `authHeaders`, `withAuthToken`, `sanitizeSpreadsheetRows`).
- **Modules:** `Home/`, `Login_Signup/`, `Appoinment_booking/`, `src-existing-user/`, `Doctor_dashboard/`, `Hod_dashboard/`, `Junior_Resident/`, `Intermediate_Doctor/`, `Xray_module/`.

---

## 2. Baseline Status Before Optimization
- **Backend tests (`npm test`):** `node --test tests/*.test.js` -> **2/2 passed** (`backend/tests/core.test.js`). No Jest/Supertest suite existed in `backend/` at baseline.
- **Database schema (`dental_db` & `dental_db_test`):** 21 tables verified cleanly on MySQL `8.0.46`.

---

## 3. Identified Issues & Planned Modifications

| Phase | Component / Area | Issue Identified | Planned Fix |
|---|---|---|---|
| **2** | `backend/config/db.js`, `doctorController.js` | Pool lacks explicit `connectionLimit`, `waitForConnections`, `queueLimit`, `connectTimeout`, `enableKeepAlive`, `maxIdle`/`idleTimeout`, and pool error handling (`mysql2` defaults to 10 connections). `addDoctor`/`updateDoctor` do not guard `conn.release()` in `finally`. | Tune pool (`DB_POOL_LIMIT` default `35`, safe under `max_connections = 151` even with 1–3 instances), configure idle/connect/queue limits, add safe error handler & `finally` connection release. |
| **3** | `kpiController.js`, `chartsController.js`, `analysisController.js`, `doctorDashboardController.js`, `hodController.js` | `kpiController.getKpiCards` runs **13 sequential queries** (`7` on `patients`, `5` on `case_sheets`, `1` on `doctors`), several using non-sargable `MONTH()`/`YEAR()`/`TIMESTAMPDIFF()`. Independent queries in charts/analysis/home run sequentially. | Consolidate 13 KPI queries into 3 single-pass sargable aggregate queries executed in parallel via `Promise.all()`; parallelize independent queries across analytics/dashboards; add short-TTL analytics cache with mutation invalidation. |
| **4** | `doctorDashboardController.js`, `CaseSheetManagement.js`, `MyAppointments.js` | `GET /api/doctor/appointments` and `GET /api/doctor/casesheets` return unbounded result sets without `LIMIT`/`OFFSET`, filtering, or total counts. | Add validated server-side pagination (`page`, `limit` default `20`, max `100`, stable sort, status/date/search filters, strict `doctor_id` isolation, `{ success, data, pagination }`) and preserve frontend calendar/table compatibility. |
| **5** | `server.js`, `consultingRoutes.js`, `routes/*.js` | Verify complete RBAC matrix; `/api/consulting/pending-count` lacks role restriction for patients; check `JWT_SECRET` enforcement & `authLimiter` threshold configurability. | Verify every route mount and sub-route against role matrix; restrict `/api/consulting/pending-count` cleanly; ensure zero hardcoded secrets. |
| **6** | `utils/mailer.js`, `resetController.js`, `patientPublicController.js` | Missing `MAIL_USER`/`MAIL_PASS` is not validated explicitly before sending mail, causing HTTP `500` instead of controlled configuration error (`503`); `forgotPassword` leaks OTP entry in `patientOtpStore` on send failure; SMTP timeouts unconfigured. | Validate SMTP credentials explicitly, configure SMTP socket/connection timeouts, delete un-sent OTP entries on failure, return controlled HTTP `503` without exposing credentials/stack traces. |
| **7** | `utils/timeUtils.js`, `patientPublicController.js`, `server.js` | `appointment_date` lacks calendar/past-date validation; `patient_db_id` & `doctor_id` FK existence not pre-checked (`500` on FK fail); missing patient double-booking check; `/api/appointments/by-date` accepts invalid dates; reschedule allows terminal statuses. | Validate ISO calendar date (`YYYY-MM-DD`), reject past dates (`400`), validate patient/doctor existence (`404`), check doctor & patient slot conflicts (`409`), block rescheduling Cancelled/Completed appointments (`400`). |
| **8** | `schema.sql`, `migrations/003_indexes_optimization.sql` | Frequent filter/sort/join columns (`appointments(doctor_id, appointment_date, status)`, `appointments(appointment_date, status, doctor_id)`, `case_sheets(doctor_id, consultation_date, status)`, `case_sheets(status, created_at)`, `patients(created_at)`, `patients(gender)`, `patients(dob)`, `prescriptions(patient_id)`, etc.) lack composite/targeted indexes. | Create idempotent migration `003_indexes_optimization.sql` (plus reversible `003_indexes_optimization_down.sql`), verify plans via `EXPLAIN`, apply to `dental_db` and `dental_db_test`. |
| **9** | `backend/server.js`, async file checks, cluster readiness | Sync `fs.existsSync` on `/uploads/:sub/:filename` hot path; sequential metadata queries in `casesheetController`/`intermediateController`/`doctorDashboardController`. | Replace blocking `fs.existsSync` with async `fs.promises.access` / `sendFile` callback handling; cache `getDoctorId` briefly or parallelize queries; profile event-loop latency & HTTP throughput. |
| **10–13** | `backend/tests/` & `k6/` | Only 2 `node --test` tests exist in `backend/`; no Jest + Supertest suite or k6 scripts in repo. | Build full Jest + Supertest integration suite (`database.integration.test.js`, `01-auth.test.js` through `04-clinical-workflows.test.js` + pagination/validation/OTP/KPI tests) against `dental_db_test`; author reusable `k6/` load/stress/spike/endurance scripts and execute Node HTTP concurrency benchmarks (recording k6 CLI unavailability explicitly). |
