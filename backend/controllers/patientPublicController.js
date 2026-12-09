const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { validatePassword } = require('../utils/passwordPolicy');
const { isValidDateString, isPastDate, parseAppointmentTime } = require('../utils/timeUtils');
const mailer = require('../utils/mailer');
const { invalidateCachePrefix } = require('../utils/cache');
const { formatDbError } = require('../utils/errorHelper');
const { saveOtp, deleteOtp, verifyOtpCode, consumeVerifiedOtp } = require('../utils/otpService');

const STAFF_READ_ROLES = new Set(['doctor', 'hod', 'junior_resident', 'intermediate_op']);
const runInTx = (fn) => (typeof db.withTransaction === 'function' ? db.withTransaction(fn) : fn(db));

const ensurePatientOrStaff = (req, res, targetPatientDbId) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return false;
  }
  if (STAFF_READ_ROLES.has(req.user.role)) return true;
  if (req.user.role === 'patient' && Number(req.user.patient_db_id) === Number(targetPatientDbId)) return true;
  res.status(403).json({ success: false, message: 'Access denied' });
  return false;
};

// POST /api/patients/register
const registerPatient = async (req, res) => {
  try {
    const {
      first_name, last_name, email, phone, password,
      dob, door_no, street, city, state, postal_code,
      country, blood_group, aadhaar_no, gender, type,
      otpVerificationToken,
    } = req.body;

    if (!first_name || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'first_name, email, phone and password are required' });
    }

    const pwErr = validatePassword(password);
    if (pwErr) {
      return res.status(400).json({ success: false, message: pwErr });
    }

    if (!otpVerificationToken) {
      return res.status(403).json({ success: false, message: 'Email OTP verification is required before registration' });
    }

    const outcome = await runInTx(async (conn) => {
      const otpCheck = await consumeVerifiedOtp(conn, email, 'signup', otpVerificationToken);
      if (!otpCheck.ok) {
        return { status: otpCheck.status, body: { success: false, message: otpCheck.message } };
      }

      const [[existingUser]] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existingUser) return { status: 409, body: { success: false, message: 'Email already registered' } };

      const [[existingPhone]] = await conn.query('SELECT id FROM patients WHERE phone = ?', [phone]);
      if (existingPhone) return { status: 409, body: { success: false, message: 'Phone number already registered' } };

      const hashedPassword = await bcrypt.hash(password, 10);

      const [userResult] = await conn.query(
        'INSERT INTO users (email, password, role) VALUES (?, ?, ?)',
        [email, hashedPassword, 'patient']
      );
      const userId = userResult.insertId;

      const [patResult] = await conn.query(
        `INSERT INTO patients
          (user_id, email, first_name, last_name, phone, gender, dob,
           door_no, street, city, state, postal_code, country, blood_group, aadhaar_no, type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, email, first_name, last_name || null, phone,
          gender || null, dob || null, door_no || null, street || null,
          city || null, state || null, postal_code || null,
          country || 'India', blood_group || null, aadhaar_no || null, type || 'OP',
        ]
      );
      const patientDbId = patResult.insertId;

      const now = new Date();
      const year = String(now.getFullYear()).slice(-2);
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const generatedPatientId = `SRMDH-${year}${month}-${String(patientDbId).padStart(4, '0')}`;
      await conn.query('UPDATE patients SET patient_id = ? WHERE id = ?', [generatedPatientId, patientDbId]);

      const token = process.env.JWT_SECRET
        ? jwt.sign(
            { user_id: userId, patient_db_id: patientDbId, patient_id: generatedPatientId, role: 'patient' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
          )
        : undefined;

      return {
        status: 200,
        body: {
          success: true,
          message: 'Patient registered successfully',
          token,
          patient_id: generatedPatientId,
          patient_db_id: patientDbId,
        },
      };
    });

    if (outcome.status === 200) {
      invalidateCachePrefix('kpi:');
      invalidateCachePrefix('charts:');
    }
    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    console.error('registerPatient error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/patients/login  — accepts email, patient_id, or phone
const loginPatient = async (req, res) => {
  try {
    const { login, password } = req.body;
    if (!login || !password) return res.status(400).json({ success: false, message: 'login and password are required' });

    const [[patient]] = await db.query(
      `SELECT p.id, p.patient_id, p.first_name, p.last_name, p.email, p.phone, p.gender, p.dob,
              u.id as user_id, u.password
       FROM patients p
       JOIN users u ON u.id = p.user_id
       WHERE (p.email = ? OR p.patient_id = ? OR p.phone = ?) AND u.is_active = TRUE`,
      [login, login, login]
    );

    if (!patient) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, patient.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign(
      {
        user_id: patient.user_id,
        patient_db_id: patient.id,
        patient_id: patient.patient_id,
        role: 'patient',
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: patient.id,
        patient_id: patient.patient_id,
        first_name: patient.first_name,
        last_name: patient.last_name,
        email: patient.email,
        phone: patient.phone,
        gender: patient.gender,
        dob: patient.dob,
      },
    });
  } catch (err) {
    console.error('loginPatient error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/by-patient-id/:patientId (PROTECTED)
const getPatientByPatientId = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
    if (!STAFF_READ_ROLES.has(req.user.role) &&
        !(req.user.role === 'patient' && req.user.patient_id === req.params.patientId)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const [[patient]] = await db.query(
      `SELECT p.id, p.patient_id, p.first_name, p.last_name, p.email, p.phone,
              p.gender, p.dob, p.door_no, p.street, p.city, p.state, p.postal_code, p.country
       FROM patients p WHERE p.patient_id = ?`,
      [req.params.patientId]
    );
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
    res.json({ success: true, ...patient });
  } catch (err) {
    console.error('getPatientByPatientId error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/:id  (by numeric DB id — PROTECTED)
const getPatientByDbId = async (req, res) => {
  try {
    if (!ensurePatientOrStaff(req, res, req.params.id)) return;

    const [[patient]] = await db.query(
      `SELECT p.id, p.patient_id, p.first_name, p.last_name, p.email, p.phone,
              p.gender, p.dob, p.door_no, p.street, p.city, p.state, p.postal_code, p.country
       FROM patients p WHERE p.id = ?`,
      [req.params.id]
    );
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
    res.json({ success: true, ...patient });
  } catch (err) {
    console.error('getPatientByDbId error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const profileOtpKey = (userId, email, phone) =>
  `u${userId}:${String(email || '').toLowerCase().trim()}:${String(phone || '').trim()}`.slice(0, 100);

// POST /api/patients/send-profile-otp (PROTECTED - patient)
const sendProfileOtp = async (req, res) => {
  let otpKey = null;
  try {
    if (!req.user || req.user.role !== 'patient') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    const { email, phone } = req.body;
    if (!email || !phone) {
      return res.status(400).json({ success: false, message: 'email and phone are required' });
    }
    if (!/^\d{10}$/.test(String(phone))) {
      return res.status(400).json({ success: false, message: 'Valid 10-digit phone number is required' });
    }
    if (typeof mailer.isSmtpConfigured === 'function' && !mailer.isSmtpConfigured()) {
      return res.status(503).json({ success: false, message: 'Email service is not configured' });
    }

    const code = String(crypto.randomInt(1000, 10000));
    otpKey = profileOtpKey(req.user.user_id, email, phone);
    await saveOtp(db, otpKey, 'profile_update', code);

    await mailer.sendMail(
      email,
      'SRM Dental Hospital - Profile Update OTP',
      `<h2>Profile Verification</h2><p>Your OTP to update your contact details is:</p><h1>${code}</h1><p>Valid for 10 minutes.</p>`
    );

    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ success: false, message: err.message });
    }
    if (otpKey) { try { await deleteOtp(db, otpKey, 'profile_update'); } catch (_) {} }
    console.error('sendProfileOtp error:', formatDbError(err));
    const status = err.status || 503;
    const message = err.code === 'SMTP_NOT_CONFIGURED'
      ? 'Email service is not configured'
      : 'Email delivery service is currently unavailable. Please try again later.';
    res.status(status).json({ success: false, message });
  }
};

// PATCH /api/patients/:id  (update personal info — PROTECTED)
const updatePatient = async (req, res) => {
  try {
    if (!ensurePatientOrStaff(req, res, req.params.id)) return;

    const { first_name, last_name, gender, dob, door_no, street, city, state, postal_code, country, email, phone, otp } = req.body;

    // Patients changing contact email/phone must supply a server-verified OTP bound to those details
    if (req.user.role === 'patient' && (email !== undefined || phone !== undefined)) {
      const cleanOtp = String(otp ?? '').trim();
      if (!cleanOtp) {
        return res.status(400).json({ success: false, message: 'Valid OTP is required to update contact details' });
      }
      const key = profileOtpKey(req.user.user_id, email, phone);
      const check = await verifyOtpCode(db, key, 'profile_update', cleanOtp);
      if (!check.ok) {
        return res.status(check.status).json({ success: false, message: check.message });
      }
      await consumeVerifiedOtp(db, key, 'profile_update', check.otpVerificationToken);
    }

    const [result] = await db.query(
      `UPDATE patients SET first_name=COALESCE(?,first_name), last_name=COALESCE(?,last_name),
        gender=COALESCE(?,gender), dob=COALESCE(?,dob),
        door_no=COALESCE(?,door_no), street=COALESCE(?,street), city=COALESCE(?,city),
        state=COALESCE(?,state), postal_code=COALESCE(?,postal_code),
        country=COALESCE(?,country), email=COALESCE(?,email), phone=COALESCE(?,phone)
       WHERE id=?`,
      [
        first_name || null, last_name || null, gender || null, dob || null,
        door_no || null, street || null, city || null, state || null,
        postal_code || null, country || null, email || null, phone || null, req.params.id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    if (email) {
      await db.query('UPDATE users SET email = ? WHERE id = (SELECT user_id FROM patients WHERE id = ?)', [email, req.params.id]);
    }

    res.json({ success: true, message: 'Patient updated successfully' });
  } catch (err) {
    console.error('updatePatient error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/patients/check-email
const checkEmailExists = async (req, res) => {
  try {
    const { email } = req.body;
    const [[row]] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    res.json({ exists: !!row });
  } catch (err) {
    console.error('checkEmailExists error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/appointments/book-patient (PROTECTED)
const bookAppointment = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
    const allowedBookingRoles = ['patient', 'doctor', 'hod', 'junior_resident'];
    if (!allowedBookingRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { patient_db_id, doctor_id, appointment_date, appointment_time, complaints } = req.body;

    if (!patient_db_id || !appointment_date || !appointment_time) {
      return res.status(400).json({ success: false, message: 'patient_db_id, appointment_date and appointment_time are required' });
    }

    if (req.user.role === 'patient' && Number(patient_db_id) !== Number(req.user.patient_db_id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!isValidDateString(appointment_date)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment_date format. Use YYYY-MM-DD' });
    }
    if (isPastDate(appointment_date)) {
      return res.status(400).json({ success: false, message: 'Cannot book an appointment in the past' });
    }

    const dbTime = parseAppointmentTime(appointment_time);
    if (!dbTime) {
      return res.status(400).json({ success: false, message: 'Invalid appointment_time format' });
    }

    const assignedDoctor = doctor_id || null;

    const outcome = await runInTx(async (conn) => {
      const [[patientExists]] = await conn.query(
        'SELECT id FROM patients WHERE id = ? LIMIT 1 FOR UPDATE',
        [patient_db_id]
      );
      if (!patientExists) {
        return { status: 404, body: { success: false, message: 'Patient not found' } };
      }

      if (assignedDoctor) {
        const [[doctorExists]] = await conn.query(
          'SELECT id FROM doctors WHERE id = ? AND is_active = TRUE LIMIT 1 FOR UPDATE',
          [assignedDoctor]
        );
        if (!doctorExists) {
          return { status: 404, body: { success: false, message: 'Doctor not found or inactive' } };
        }

        const [[conflict]] = await conn.query(
          `SELECT id FROM appointments
           WHERE doctor_id = ? AND appointment_date = ? AND appointment_time = ?
             AND status NOT IN ('Cancelled', 'No Show')
           LIMIT 1 FOR UPDATE`,
          [assignedDoctor, appointment_date, dbTime]
        );
        if (conflict) {
          return { status: 409, body: { success: false, message: 'Selected time slot is already booked' } };
        }
      }

      const [[patientConflict]] = await conn.query(
        `SELECT id FROM appointments
         WHERE patient_id = ? AND appointment_date = ? AND appointment_time = ?
           AND status NOT IN ('Cancelled', 'No Show')
         LIMIT 1 FOR UPDATE`,
        [patient_db_id, appointment_date, dbTime]
      );
      if (patientConflict) {
        return { status: 409, body: { success: false, message: 'You already have an appointment booked at this date and time' } };
      }

      const [result] = await conn.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status)
         VALUES (?, ?, ?, ?, 'Scheduled')`,
        [patient_db_id, assignedDoctor, appointment_date, dbTime]
      );
      const appointmentId = result.insertId;

      if (Array.isArray(complaints) && complaints.length > 0) {
        const [[firstComplaint]] = await conn.query('SELECT id FROM complaints LIMIT 1');
        if (firstComplaint) {
          for (const complaint of complaints) {
            await conn.query(
              'INSERT INTO appointment_complaints (appointment_id, complaint_id, custom_text) VALUES (?, ?, ?)',
              [appointmentId, firstComplaint.id, complaint]
            );
          }
        }
      }

      return {
        status: 200,
        body: { success: true, message: 'Appointment booked successfully', appointment_id: appointmentId },
      };
    });

    if (outcome.status === 200) {
      invalidateCachePrefix('charts:');
      invalidateCachePrefix('analysis:');
      invalidateCachePrefix('hod:reports');
      if (assignedDoctor) invalidateCachePrefix(`doctor_home:${assignedDoctor}`);
    }
    return res.status(outcome.status).json(outcome.body);
  } catch (err) {
    console.error('bookAppointment error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/appointments/patient/:patientId (PROTECTED)
const getAppointmentsByPatient = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
    if (!STAFF_READ_ROLES.has(req.user.role) &&
        !(req.user.role === 'patient' && req.user.patient_id === req.params.patientId)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const { patientId } = req.params;
    const [appointments] = await db.query(
      `SELECT a.id, a.appointment_date, a.appointment_time, a.status,
              d.name AS doctor_name, a.doctor_id,
              (SELECT GROUP_CONCAT(ac.custom_text SEPARATOR ', ')
               FROM appointment_complaints ac WHERE ac.appointment_id = a.id) AS complaint
       FROM appointments a
       JOIN patients p ON a.patient_id = p.id
       LEFT JOIN doctors d ON a.doctor_id = d.id
       WHERE p.patient_id = ?
       ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
      [patientId]
    );
    res.json({ success: true, appointments });
  } catch (err) {
    console.error('getAppointmentsByPatient error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/appointments/cancel/:id (PROTECTED)
const cancelAppointment = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });

    const [[appt]] = await db.query('SELECT id, patient_id FROM appointments WHERE id = ?', [req.params.id]);
    if (!appt) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (!['doctor', 'hod'].includes(req.user.role) &&
        !(req.user.role === 'patient' && Number(appt.patient_id) === Number(req.user.patient_db_id))) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await db.query(`UPDATE appointments SET status='Cancelled' WHERE id = ?`, [req.params.id]);
    invalidateCachePrefix('charts:');
    invalidateCachePrefix('hod:reports');
    res.json({ success: true, message: 'Appointment cancelled' });
  } catch (err) {
    console.error('cancelAppointment error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/history/:patientDbId (PROTECTED)
const getPatientHistory = async (req, res) => {
  try {
    if (!ensurePatientOrStaff(req, res, req.params.patientDbId)) return;

    const [rows] = await db.query(
      `SELECT cs.id, cs.consultation_date AS date, d.name AS doctor,
              cs.chief_complaint AS complaint, p3.treatment_plan AS treatment,
              pr.id AS prescriptionId
       FROM case_sheets cs
       JOIN doctors d ON cs.doctor_id = d.id
       LEFT JOIN case_sheet_page3 p3 ON p3.case_sheet_id = cs.id
       LEFT JOIN prescriptions pr ON pr.case_sheet_id = cs.id
       WHERE cs.patient_id = ?
       ORDER BY cs.consultation_date DESC, cs.id DESC`,
      [req.params.patientDbId]
    );
    res.json(rows);
  } catch (err) {
    console.error('getPatientHistory error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/casesheet-summary/:caseSheetId (PROTECTED)
const getCaseSummary = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });

    const [[row]] = await db.query(
      `SELECT cs.id, cs.patient_id AS patient_db_id, cs.consultation_date, cs.chief_complaint, d.name AS doctor,
              p1.present_complaints, p1.personal_history, p1.past_diseases, p1.other_disease,
              p1.has_allergy, p1.allergy_details, p1.consent_file_name, p1.video_consent_recorded,
              p2.provisional_diagnosis, p2.xray_file_name,
              p3.final_diagnosis, p3.treatment_plan
       FROM case_sheets cs
       JOIN doctors d ON cs.doctor_id = d.id
       LEFT JOIN case_sheet_page1 p1 ON p1.case_sheet_id = cs.id
       LEFT JOIN case_sheet_page2 p2 ON p2.case_sheet_id = cs.id
       LEFT JOIN case_sheet_page3 p3 ON p3.case_sheet_id = cs.id
       WHERE cs.id = ?`,
      [req.params.caseSheetId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Case sheet not found' });

    if (!STAFF_READ_ROLES.has(req.user.role) &&
        !(req.user.role === 'patient' && Number(row.patient_db_id) === Number(req.user.patient_db_id))) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let personalHistory = null;
    let pastDiseases = null;
    try { personalHistory = row.personal_history ? JSON.parse(row.personal_history) : null; } catch (_) {}
    try { pastDiseases = row.past_diseases ? JSON.parse(row.past_diseases) : null; } catch (_) {}

    res.json({
      success: true,
      data: {
        chiefComplaint: row.chief_complaint,
        historyOfPresentIllness: row.present_complaints,
        medicalHistory: { personalHistory, pastDiseases, otherDisease: row.other_disease },
        drugAllergy: row.has_allergy ? (row.allergy_details || 'Allergy present — no details recorded') : 'No known drug allergy',
        diagnosis: row.final_diagnosis || row.provisional_diagnosis,
        radiograph: row.xray_file_name ? `/uploads/xrays/${row.xray_file_name}` : null,
        treatmentPlan: row.treatment_plan,
        consent: {
          fileUrl: row.consent_file_name ? `/uploads/consent/${row.consent_file_name}` : null,
          videoRecorded: !!row.video_consent_recorded,
        },
        doctor: row.doctor,
        consultationDate: row.consultation_date,
      },
    });
  } catch (err) {
    console.error('getCaseSummary error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/patients/forgot-password  — sends OTP email
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  try {
    if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
    if (typeof mailer.isSmtpConfigured === 'function' && !mailer.isSmtpConfigured()) {
      return res.status(503).json({ success: false, message: 'Email service is not configured' });
    }
    const [[patient]] = await db.query('SELECT id FROM patients WHERE email = ?', [email]);
    if (!patient) {
      return res.json({ success: true, message: 'If an account exists for this email, an OTP has been sent.' });
    }
    const otp = String(crypto.randomInt(100000, 1000000));
    await saveOtp(db, email, 'patient_reset', otp);
    await mailer.sendMail(
      email,
      'SRM Dental Hospital - Password Reset OTP',
      `<h2>SRM Dental Hospital</h2><p>Your OTP for password reset is:</p><h1 style="color:#4caf93">${otp}</h1><p>Valid for 10 minutes. Do not share.</p>`
    );
    res.json({ success: true, message: 'If an account exists for this email, an OTP has been sent.' });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ success: false, message: err.message });
    }
    if (email) { try { await deleteOtp(db, email, 'patient_reset'); } catch (_) {} }
    console.error('forgotPassword error:', formatDbError(err));
    const status = err.status || 503;
    const message = err.code === 'SMTP_NOT_CONFIGURED'
      ? 'Email service is not configured'
      : 'Email delivery service is currently unavailable. Please try again later.';
    res.status(status).json({ success: false, message });
  }
};

// POST /api/patients/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'email, otp and newPassword are required' });

    const pwErr = validatePassword(newPassword);
    if (pwErr) return res.status(400).json({ success: false, message: pwErr });

    const check = await verifyOtpCode(db, email, 'patient_reset', otp);
    if (!check.ok) {
      return res.status(check.status).json({ success: false, message: check.message });
    }
    await consumeVerifiedOtp(db, email, 'patient_reset', check.otpVerificationToken);

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users u JOIN patients p ON u.id = p.user_id SET u.password = ? WHERE p.email = ?', [hashedPassword, email]);
    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    console.error('resetPassword error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/prescription/:prescriptionId (PROTECTED)
const getPatientPrescription = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });

    const [[pr]] = await db.query(
      'SELECT * FROM prescriptions WHERE id = ?',
      [req.params.prescriptionId]
    );
    if (!pr) return res.status(404).json({ success: false, message: 'Prescription not found' });

    if (!STAFF_READ_ROLES.has(req.user.role) &&
        !(req.user.role === 'patient' && Number(pr.patient_id) === Number(req.user.patient_db_id))) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const [meds] = await db.query(
      'SELECT * FROM prescription_medicines WHERE prescription_id = ? ORDER BY id',
      [pr.id]
    );

    const foodLabel = (f) => ({ Before: 'Before Food', After: 'After Food', With: 'With Food' }[f] || '');

    const medicines = meds.map((m) => ({
      type: m.type || '',
      name: m.name || '',
      dosage: { M: !!m.dosage_m, AN: !!m.dosage_an, E: !!m.dosage_e, N: !!m.dosage_n },
      quantityPerIntake: m.quantity_per_intake || '',
      food: foodLabel(m.food),
      duration: m.duration_days != null ? `${m.duration_days} days` : '',
      notes: m.notes || '',
    }));

    const nextVisit = pr.next_visit_date
      ? (pr.next_visit_date instanceof Date
          ? pr.next_visit_date.toISOString().slice(0, 10)
          : String(pr.next_visit_date).slice(0, 10))
      : '';

    res.json({
      success: true,
      data: {
        id: pr.id,
        case_sheet_id: pr.case_sheet_id,
        advice: pr.advice || '',
        next_visit_date: nextVisit,
        medicines,
      },
    });
  } catch (err) {
    console.error('getPatientPrescription error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/departments
const getDepartments = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, name FROM departments WHERE is_active = 1 ORDER BY name');
    res.json({ success: true, departments: rows });
  } catch (err) {
    console.error('getDepartments error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/patients/doctors/by-department/:deptId
const getDoctorsByDepartment = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, specialization FROM doctors
       WHERE department_id = ? AND is_active = 1 AND role_title NOT IN ('HOD','Head of Department')
       ORDER BY name`,
      [req.params.deptId]
    );
    res.json({ success: true, doctors: rows });
  } catch (err) {
    console.error('getDoctorsByDepartment error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  registerPatient,
  loginPatient,
  getPatientByPatientId,
  getPatientByDbId,
  sendProfileOtp,
  updatePatient,
  checkEmailExists,
  bookAppointment,
  getAppointmentsByPatient,
  cancelAppointment,
  getPatientHistory,
  getCaseSummary,
  forgotPassword,
  resetPassword,
  getPatientPrescription,
  getDepartments,
  getDoctorsByDepartment,
};
