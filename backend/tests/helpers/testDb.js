// Configure isolated test environment BEFORE importing app or db
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'dental_db_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'jest_test_jwt_secret_key';
process.env.AUTH_RATE_LIMIT_MAX = '5000';
process.env.MAIL_USER = '';
process.env.MAIL_PASS = '';

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const db = require('../../config/db');
const { clearAnalyticsCache } = require('../../utils/cache');
const { issueVerificationToken } = require('../../utils/otpService');

const createVerifiedSignupToken = async (email) => {
  const cleanEmail = String(email).toLowerCase().trim();
  const code = '1234';
  const otpHash = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`${cleanEmail}:signup:${code}`)
    .digest('hex');
  await db.query(
    `INSERT INTO otp_verifications (email, purpose, otp_hash, attempts, resend_count, last_sent_at, expires_at, verified, used)
     VALUES (?, 'signup', ?, 0, 1, NOW(), DATE_ADD(NOW(), INTERVAL 10 MINUTE), 1, 0)
     ON DUPLICATE KEY UPDATE otp_hash=VALUES(otp_hash), verified=1, used=0, expires_at=VALUES(expires_at)`,
    [cleanEmail, otpHash]
  );
  return issueVerificationToken(cleanEmail, 'signup');
};

const signToken = (payload, opts = {}) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2h', ...opts });

/**
 * Clears all domain tables in FK-safe order and seeds deterministic base
 * department, complaint, staff, and patient accounts in dental_db_test.
 */
const resetAndSeedTestDb = async () => {
  if (db.config?.connectionConfig?.database && db.config.connectionConfig.database !== 'dental_db_test') {
    throw new Error(`Refusing destructive reset on non-test DB: ${db.config.connectionConfig.database}`);
  }
  const [[dbCheck]] = await db.query('SELECT DATABASE() AS dbName');
  if (!dbCheck || dbCheck.dbName !== 'dental_db_test') {
    throw new Error(`Refusing destructive reset on unexpected DB: ${dbCheck?.dbName}`);
  }

  clearAnalyticsCache();

  await db.query('SET FOREIGN_KEY_CHECKS = 0');
  const tables = [
    'staff_setup_tokens',
    'otp_verifications',
    'patient_forwards',
    'consulting_requests',
    'treatment_sessions',
    'xrays',
    'case_sheet_images',
    'patient_transfers',
    'prescription_medicines',
    'prescriptions',
    'case_sheet_surgeries',
    'case_sheet_hospitalizations',
    'case_sheet_page3',
    'case_sheet_page2',
    'case_sheet_page1',
    'case_sheets',
    'appointment_complaints',
    'appointments',
    'complaints',
    'doctors',
    'departments',
    'patients',
    'users',
  ];
  for (const tbl of tables) {
    await db.query(`TRUNCATE TABLE \`${tbl}\``);
  }
  await db.query('SET FOREIGN_KEY_CHECKS = 1');

  const pwHash = await bcrypt.hash('TestPass@123', 6);

  const [deptRes] = await db.query(
    `INSERT INTO departments (name, description, is_active) VALUES ('Oral Medicine', 'General diagnosis', 1)`
  );
  const departmentId = deptRes.insertId;

  const [compRes] = await db.query(
    `INSERT INTO complaints (name, is_active) VALUES ('Toothache', 1)`
  );
  const complaintId = compRes.insertId;

  const insertUser = async (email, role) => {
    const [r] = await db.query(
      'INSERT INTO users (email, password, role, is_active) VALUES (?, ?, ?, 1)',
      [email, pwHash, role]
    );
    return r.insertId;
  };

  const hodUserId = await insertUser('hod@test.local', 'hod');
  const doc1UserId = await insertUser('doc1@test.local', 'doctor');
  const doc2UserId = await insertUser('doc2@test.local', 'doctor');
  const juniorUserId = await insertUser('junior@test.local', 'junior_resident');
  const interUserId = await insertUser('inter@test.local', 'intermediate_op');
  const xrayUserId = await insertUser('xray@test.local', 'xray_technician');
  const pat1UserId = await insertUser('pat1@test.local', 'patient');
  const pat2UserId = await insertUser('pat2@test.local', 'patient');

  const insertDoc = async (uid, empId, name, phone, roleTitle) => {
    const [r] = await db.query(
      `INSERT INTO doctors (user_id, emp_id, name, phone_primary, designation, department_id, specialization, role_title, is_active)
       VALUES (?, ?, ?, ?, 'Prof', ?, 'Dentistry', ?, 1)`,
      [uid, empId, name, phone, departmentId, roleTitle]
    );
    return r.insertId;
  };

  const hodDoctorId = await insertDoc(hodUserId, 'EMP-HOD-1', 'Dr. HOD Test', '9000000001', 'Head of Department');
  const doc1Id = await insertDoc(doc1UserId, 'EMP-DOC-1', 'Dr. One', '9000000002', 'Senior Doctor');
  const doc2Id = await insertDoc(doc2UserId, 'EMP-DOC-2', 'Dr. Two', '9000000003', 'Doctor');
  const juniorDoctorId = await insertDoc(juniorUserId, 'EMP-JR-1', 'Dr. Junior', '9000000004', 'Junior Resident');
  await insertDoc(interUserId, 'EMP-INT-1', 'Dr. Inter', '9000000005', 'Intermediate OP');

  const [pat1Res] = await db.query(
    `INSERT INTO patients (user_id, patient_id, first_name, last_name, email, phone, gender, dob, type)
     VALUES (?, 'SRMDH-2612-0001', 'Patient', 'One', 'pat1@test.local', '9888800001', 'Male', '1995-05-10', 'OP')`,
    [pat1UserId]
  );
  const pat1DbId = pat1Res.insertId;

  const [pat2Res] = await db.query(
    `INSERT INTO patients (user_id, patient_id, first_name, last_name, email, phone, gender, dob, type)
     VALUES (?, 'SRMDH-2612-0002', 'Child', 'Two', 'pat2@test.local', '9888800002', 'Female', DATE_SUB(CURDATE(), INTERVAL 10 YEAR), 'OP')`,
    [pat2UserId]
  );
  const pat2DbId = pat2Res.insertId;

  return {
    departmentId,
    complaintId,
    users: {
      hod: { id: hodUserId, doctorId: hodDoctorId, email: 'hod@test.local', token: signToken({ user_id: hodUserId, role: 'hod' }) },
      doc1: { id: doc1UserId, doctorId: doc1Id, email: 'doc1@test.local', token: signToken({ user_id: doc1UserId, role: 'doctor' }) },
      doc2: { id: doc2UserId, doctorId: doc2Id, email: 'doc2@test.local', token: signToken({ user_id: doc2UserId, role: 'doctor' }) },
      junior: { id: juniorUserId, doctorId: juniorDoctorId, email: 'junior@test.local', token: signToken({ user_id: juniorUserId, role: 'junior_resident' }) },
      inter: { id: interUserId, email: 'inter@test.local', token: signToken({ user_id: interUserId, role: 'intermediate_op' }) },
      xray: { id: xrayUserId, email: 'xray@test.local', token: signToken({ user_id: xrayUserId, role: 'xray_technician' }) },
      pat1: { id: pat1UserId, patientDbId: pat1DbId, patientId: 'SRMDH-2612-0001', email: 'pat1@test.local', token: signToken({ user_id: pat1UserId, patient_db_id: pat1DbId, patient_id: 'SRMDH-2612-0001', role: 'patient' }) },
      pat2: { id: pat2UserId, patientDbId: pat2DbId, patientId: 'SRMDH-2612-0002', email: 'pat2@test.local', token: signToken({ user_id: pat2UserId, patient_db_id: pat2DbId, patient_id: 'SRMDH-2612-0002', role: 'patient' }) },
    },
  };
};

module.exports = {
  db,
  signToken,
  createVerifiedSignupToken,
  resetAndSeedTestDb,
  closePool: () => db.end(),
};
