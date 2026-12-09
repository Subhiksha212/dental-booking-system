-- =============================================================
-- Migration 004 — Persistent OTP Verifications & Staff Setup Tokens
-- Safe, idempotent creation of security persistence tables without
-- altering or dropping any existing records or tables.
-- =============================================================

CREATE TABLE IF NOT EXISTS `otp_verifications` (
  `id`           INT          NOT NULL AUTO_INCREMENT,
  `email`        VARCHAR(100) NOT NULL,
  `purpose`      ENUM('signup','reset','patient_reset','profile_update') NOT NULL,
  `otp_hash`     VARCHAR(128) NOT NULL,
  `attempts`     INT          NOT NULL DEFAULT 0,
  `resend_count` INT          NOT NULL DEFAULT 1,
  `last_sent_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at`   DATETIME     NOT NULL,
  `verified`     TINYINT(1)   NOT NULL DEFAULT 0,
  `used`         TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_email_purpose` (`email`, `purpose`),
  KEY `idx_otp_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS `staff_setup_tokens` (
  `id`         INT          NOT NULL AUTO_INCREMENT,
  `user_id`    INT          NOT NULL,
  `token_hash` VARCHAR(128) NOT NULL,
  `expires_at` DATETIME     NOT NULL,
  `used`       TINYINT(1)   NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_token_hash` (`token_hash`),
  KEY `idx_staff_token_user` (`user_id`),
  CONSTRAINT `fk_staff_setup_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
