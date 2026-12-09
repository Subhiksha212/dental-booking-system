-- =============================================================
-- Migration 002 — New Modules (Junior Resident, Intermediate OP,
-- Forwarded Patients, Casesheet Review workflow)
--
-- Safe to run against the EXISTING live database (idempotent:
-- CREATE TABLE IF NOT EXISTS + guarded ALTERs). Run once:
--   mysql -u root -p dental_db < backend/migrations/002_new_modules.sql
--
-- This also documents four tables that earlier code already reads
-- and writes (case_sheet_images, xrays, treatment_sessions,
-- consulting_requests) but that were never added to schema.sql.
-- If they already exist in your live DB, these CREATE TABLE
-- statements are no-ops.
-- =============================================================

USE dental_db;

-- -------------------------------------------------------------
-- 1. Add the two new staff roles used by the frontend
--    (Junior Resident / Intermediate OP portals) — previously
--    only 'patient','doctor','hod' were allowed in schema.sql, so
--    these users could not log in at all. Also folds in
--    'xray_technician', which the live DB already had (added
--    manually at some point, never reflected in schema.sql) —
--    confirmed by querying existing users before writing this;
--    without it this ALTER fails with "Data truncated for column
--    'role'" against the live database.
-- -------------------------------------------------------------
ALTER TABLE `users`
  MODIFY COLUMN `role` ENUM('patient','doctor','hod','junior_resident','intermediate_op','xray_technician') NOT NULL;

-- -------------------------------------------------------------
-- 2. Fix `type_of_case` — kpiController already queries
--    type_of_case = 'MLC' but the enum never had that value.
-- -------------------------------------------------------------
ALTER TABLE `case_sheets`
  MODIFY COLUMN `type_of_case` ENUM('CGHS','IP','MLC','Master Health Checkup','Assault','Camp','General') DEFAULT NULL;

-- -------------------------------------------------------------
-- 3. Add 'Forwarded' to case_sheets.status — set when an
--    Intermediate OP forwards a junior's casesheet to a named
--    Doctor/HOD (see patient_forwards below).
-- -------------------------------------------------------------
ALTER TABLE `case_sheets`
  MODIFY COLUMN `status` ENUM('Waiting','Approved','Redo','Completed','Forwarded') DEFAULT 'Waiting';

-- -------------------------------------------------------------
-- 4. `case_sheet_page1.consent_file_path` — uploadController.js
--    reads/writes this column; it was missing from schema.sql.
-- -------------------------------------------------------------
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'dental_db' AND TABLE_NAME = 'case_sheet_page1' AND COLUMN_NAME = 'consent_file_path'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `case_sheet_page1` ADD COLUMN `consent_file_path` VARCHAR(255) DEFAULT NULL AFTER `consent_file_name`',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- -------------------------------------------------------------
-- 5. case_sheet_images — used by uploadController.js / doctorDashboardController.js
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `case_sheet_images` (
  `id`             INT          NOT NULL AUTO_INCREMENT,
  `case_sheet_id`  INT          NOT NULL,
  `image_type`     ENUM('before','after') NOT NULL,
  `file_name`      VARCHAR(255) NOT NULL,
  `file_path`      VARCHAR(255) NOT NULL,
  `sort_order`     INT          DEFAULT 0,
  `created_at`     DATETIME     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `case_sheet_id` (`case_sheet_id`),
  CONSTRAINT `case_sheet_images_ibfk_1` FOREIGN KEY (`case_sheet_id`) REFERENCES `case_sheets` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 6. xrays — used by backend/routes/xrays.js
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `xrays` (
  `id`             INT          NOT NULL AUTO_INCREMENT,
  `patient_id`     INT          NOT NULL,
  `appointment_id` INT          DEFAULT NULL,
  `uploaded_by`    INT          DEFAULT NULL,
  `original_name`  VARCHAR(255) DEFAULT NULL,
  `stored_name`    VARCHAR(255) NOT NULL,
  `mime_type`      VARCHAR(100) DEFAULT NULL,
  `file_size`      INT          DEFAULT NULL,
  `uploaded_at`    DATETIME     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `patient_id` (`patient_id`),
  KEY `appointment_id` (`appointment_id`),
  CONSTRAINT `xrays_ibfk_1` FOREIGN KEY (`patient_id`)     REFERENCES `patients`     (`id`),
  CONSTRAINT `xrays_ibfk_2` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`),
  CONSTRAINT `xrays_ibfk_3` FOREIGN KEY (`uploaded_by`)    REFERENCES `users`        (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 7. treatment_sessions — used by backend/controllers/treatmentController.js
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `treatment_sessions` (
  `id`                    INT          NOT NULL AUTO_INCREMENT,
  `appointment_id`        INT          NOT NULL,
  `patient_id`            INT          DEFAULT NULL,
  `patient_name`          VARCHAR(150) DEFAULT NULL,
  `casesheet_label`       VARCHAR(100) DEFAULT NULL,
  `junior_doctor_user_id` INT          NOT NULL,
  `started_at`            DATETIME     DEFAULT NULL,
  `completed_at`          DATETIME     DEFAULT NULL,
  `duration_seconds`      INT          DEFAULT NULL,
  `status`                ENUM('in_progress','completed') DEFAULT 'in_progress',
  `created_at`            DATETIME     DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `appointment_id` (`appointment_id`),
  KEY `junior_doctor_user_id` (`junior_doctor_user_id`),
  CONSTRAINT `treatment_sessions_ibfk_1` FOREIGN KEY (`appointment_id`)        REFERENCES `appointments` (`id`),
  CONSTRAINT `treatment_sessions_ibfk_2` FOREIGN KEY (`junior_doctor_user_id`) REFERENCES `users`        (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- -------------------------------------------------------------
-- 8. consulting_requests — used by backend/controllers/consultingController.js
--    Extended with case_sheet_id + sent_by_user_id now that
--    Intermediate OP gets a real login (previously this table
--    only had a free-text sent_by_name since intermediate had no JWT).
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `consulting_requests` (
  `id`              INT          NOT NULL AUTO_INCREMENT,
  `case_sheet_id`   INT          DEFAULT NULL,
  `sent_by_user_id` INT          DEFAULT NULL,
  `sent_by_name`    VARCHAR(255) NOT NULL,
  `target_role`     ENUM('doctor','hod') NOT NULL,
  `patient_name`    VARCHAR(255) DEFAULT NULL,
  `patient_id`      VARCHAR(50)  DEFAULT NULL,
  `casesheet_label` VARCHAR(100) DEFAULT NULL,
  `question`        TEXT         NOT NULL,
  `reply`           TEXT,
  `replied_by_name` VARCHAR(255) DEFAULT NULL,
  `status`          ENUM('pending','replied') DEFAULT 'pending',
  `created_at`      DATETIME     DEFAULT CURRENT_TIMESTAMP,
  `replied_at`      DATETIME     DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_target` (`target_role`),
  KEY `idx_sender` (`sent_by_name`),
  KEY `case_sheet_id` (`case_sheet_id`),
  KEY `sent_by_user_id` (`sent_by_user_id`),
  CONSTRAINT `consulting_requests_ibfk_1` FOREIGN KEY (`case_sheet_id`)   REFERENCES `case_sheets` (`id`),
  CONSTRAINT `consulting_requests_ibfk_2` FOREIGN KEY (`sent_by_user_id`) REFERENCES `users`       (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- In case consulting_requests already existed from earlier manual setup
-- (without these two columns), add them now.
SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'dental_db' AND TABLE_NAME = 'consulting_requests' AND COLUMN_NAME = 'case_sheet_id'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `consulting_requests` ADD COLUMN `case_sheet_id` INT DEFAULT NULL AFTER `id`, ADD KEY `case_sheet_id` (`case_sheet_id`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col_exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'dental_db' AND TABLE_NAME = 'consulting_requests' AND COLUMN_NAME = 'sent_by_user_id'
);
SET @sql := IF(@col_exists = 0,
  'ALTER TABLE `consulting_requests` ADD COLUMN `sent_by_user_id` INT DEFAULT NULL AFTER `case_sheet_id`, ADD KEY `sent_by_user_id` (`sent_by_user_id`)',
  'SELECT 1'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- -------------------------------------------------------------
-- 9. patient_forwards — NEW dedicated table for the "Forwarded
--    Patients" feature (Doctor/HOD Patient Management). Kept
--    separate from patient_transfers, which backs the existing
--    HOD "Transfer" workflow.
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `patient_forwards` (
  `id`                    INT  NOT NULL AUTO_INCREMENT,
  `case_sheet_id`         INT  DEFAULT NULL,
  `appointment_id`        INT  DEFAULT NULL,
  `patient_id`            INT  NOT NULL,
  `from_doctor_id`        INT  DEFAULT NULL,
  `to_doctor_id`          INT  NOT NULL,
  `forwarded_by_user_id`  INT  DEFAULT NULL,
  `chief_complaint`       TEXT,
  `reason`                TEXT,
  `status`                ENUM('Pending','Reviewed','Completed') DEFAULT 'Pending',
  `forwarded_at`          DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at`            DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `patient_id`     (`patient_id`),
  KEY `from_doctor_id` (`from_doctor_id`),
  KEY `to_doctor_id`   (`to_doctor_id`),
  KEY `case_sheet_id`  (`case_sheet_id`),
  KEY `forwarded_by_user_id` (`forwarded_by_user_id`),
  CONSTRAINT `patient_forwards_ibfk_1` FOREIGN KEY (`patient_id`)    REFERENCES `patients`     (`id`),
  CONSTRAINT `patient_forwards_ibfk_2` FOREIGN KEY (`from_doctor_id`) REFERENCES `doctors`     (`id`),
  CONSTRAINT `patient_forwards_ibfk_3` FOREIGN KEY (`to_doctor_id`)   REFERENCES `doctors`     (`id`),
  CONSTRAINT `patient_forwards_ibfk_4` FOREIGN KEY (`case_sheet_id`)  REFERENCES `case_sheets` (`id`),
  CONSTRAINT `patient_forwards_ibfk_5` FOREIGN KEY (`appointment_id`) REFERENCES `appointments` (`id`),
  CONSTRAINT `patient_forwards_ibfk_6` FOREIGN KEY (`forwarded_by_user_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
