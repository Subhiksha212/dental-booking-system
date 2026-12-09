-- =============================================================
-- Migration 003 — Performance Indexes Optimization (Safe & Idempotent)
-- Adds composite and lookup indexes for KPI, analytics, charts,
-- doctor pagination, slot availability, and clinical queues across
-- all 21 tables without dropping any tables, columns, or records.
-- =============================================================

DROP PROCEDURE IF EXISTS add_index_if_missing;

DELIMITER $$
CREATE PROCEDURE add_index_if_missing(
  IN p_table VARCHAR(64),
  IN p_index VARCHAR(64),
  IN p_columns VARCHAR(255)
)
BEGIN
  DECLARE idx_count INT DEFAULT 0;
  SELECT COUNT(*) INTO idx_count
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = p_table
    AND INDEX_NAME = p_index;

  IF idx_count = 0 THEN
    SET @ddl = CONCAT('ALTER TABLE `', p_table, '` ADD INDEX `', p_index, '` (', p_columns, ')');
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CALL add_index_if_missing('patients',            'idx_patients_created_at',      '`created_at`');
CALL add_index_if_missing('patients',            'idx_patients_gender',          '`gender`');
CALL add_index_if_missing('patients',            'idx_patients_dob',             '`dob`');

CALL add_index_if_missing('doctors',             'idx_doctors_active_name',      '`is_active`, `name`');

CALL add_index_if_missing('appointments',        'idx_appt_doc_date_time_stat',  '`doctor_id`, `appointment_date`, `appointment_time`, `status`');
CALL add_index_if_missing('appointments',        'idx_appt_date_status_doc',     '`appointment_date`, `status`, `doctor_id`');
CALL add_index_if_missing('appointments',        'idx_appt_status',              '`status`');

CALL add_index_if_missing('case_sheets',         'idx_cs_doc_date_id',           '`doctor_id`, `consultation_date`, `id`');
CALL add_index_if_missing('case_sheets',         'idx_cs_doc_status',            '`doctor_id`, `status`');
CALL add_index_if_missing('case_sheets',         'idx_cs_status_created',        '`status`, `created_at`');
CALL add_index_if_missing('case_sheets',         'idx_cs_type_ref',              '`type_of_case`, `referred_in`, `referred_out`');

CALL add_index_if_missing('prescriptions',       'idx_prescriptions_patient_id', '`patient_id`');

CALL add_index_if_missing('treatment_sessions',  'idx_ts_junior_status_start',   '`junior_doctor_user_id`, `status`, `started_at`');
CALL add_index_if_missing('treatment_sessions',  'idx_ts_started_at',            '`started_at`');

CALL add_index_if_missing('consulting_requests', 'idx_cr_target_status_created', '`target_role`, `status`, `created_at`');
CALL add_index_if_missing('consulting_requests', 'idx_cr_sender_status_created', '`sent_by_user_id`, `status`, `created_at`');

CALL add_index_if_missing('patient_forwards',    'idx_pf_to_doc_forwarded',      '`to_doctor_id`, `forwarded_at`');
CALL add_index_if_missing('patient_forwards',    'idx_pf_casesheet_status',      '`case_sheet_id`, `status`');

CALL add_index_if_missing('patient_transfers',   'idx_pt_to_doc_transferred',    '`to_doctor_id`, `transferred_at`');

CALL add_index_if_missing('xrays',               'idx_xrays_patient_uploaded',   '`patient_id`, `uploaded_at`');

DROP PROCEDURE IF EXISTS add_index_if_missing;
