-- =============================================================
-- Rollback for Migration 003 — Performance Indexes Optimization
-- Safely drops only indexes introduced by 003_indexes_optimization.sql.
-- =============================================================

DROP PROCEDURE IF EXISTS drop_index_if_exists;

DELIMITER $$
CREATE PROCEDURE drop_index_if_exists(
  IN p_table VARCHAR(64),
  IN p_index VARCHAR(64)
)
BEGIN
  DECLARE idx_count INT DEFAULT 0;
  SELECT COUNT(*) INTO idx_count
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = p_table
    AND INDEX_NAME = p_index;

  IF idx_count > 0 THEN
    SET @ddl = CONCAT('ALTER TABLE `', p_table, '` DROP INDEX `', p_index, '`');
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

CALL drop_index_if_exists('patients',            'idx_patients_created_at');
CALL drop_index_if_exists('patients',            'idx_patients_gender');
CALL drop_index_if_exists('patients',            'idx_patients_dob');
CALL drop_index_if_exists('doctors',             'idx_doctors_active_name');
CALL drop_index_if_exists('appointments',        'idx_appt_doc_date_time_stat');
CALL drop_index_if_exists('appointments',        'idx_appt_date_status_doc');
CALL drop_index_if_exists('appointments',        'idx_appt_status');
CALL drop_index_if_exists('case_sheets',         'idx_cs_doc_date_id');
CALL drop_index_if_exists('case_sheets',         'idx_cs_doc_status');
CALL drop_index_if_exists('case_sheets',         'idx_cs_status_created');
CALL drop_index_if_exists('case_sheets',         'idx_cs_type_ref');
CALL drop_index_if_exists('prescriptions',       'idx_prescriptions_patient_id');
CALL drop_index_if_exists('treatment_sessions',  'idx_ts_junior_status_start');
CALL drop_index_if_exists('treatment_sessions',  'idx_ts_started_at');
CALL drop_index_if_exists('consulting_requests', 'idx_cr_target_status_created');
CALL drop_index_if_exists('consulting_requests', 'idx_cr_sender_status_created');
CALL drop_index_if_exists('patient_forwards',    'idx_pf_to_doc_forwarded');
CALL drop_index_if_exists('patient_forwards',    'idx_pf_casesheet_status');
CALL drop_index_if_exists('patient_transfers',   'idx_pt_to_doc_transferred');
CALL drop_index_if_exists('xrays',               'idx_xrays_patient_uploaded');

DROP PROCEDURE IF EXISTS drop_index_if_exists;
