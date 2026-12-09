const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { uploadXray, getPublicUrl } = require('../utils/uploadService');
const { deleteFile, hasValidMagicBytes } = require('../services/uploadService');
const { protect, roleCheck } = require('../middleware/authMiddleware');

// GET /api/xrays/patient-info/search?q=...  OR  /api/xrays/patient-info/:patientId?q=...
router.get(['/patient-info', '/patient-info/:patientId'], protect, async (req, res) => {
  const paramVal = (req.params.patientId && req.params.patientId !== 'search' && req.params.patientId !== 'null')
    ? req.params.patientId : null;
  const q = req.query.q ? req.query.q.trim()
    : (req.query.patientId ? req.query.patientId.trim() : paramVal);

  if (!q) return res.status(400).json({ success: false, message: 'Please enter a Patient ID, Phone Number, or Username.' });

  let matchedAppointmentId = null;
  try {
    let patient = null;

    // Try appointment ID first (numeric)
    if (/^\d+$/.test(q)) {
      const [appts] = await db.execute('SELECT id, patient_id FROM appointments WHERE id = ? LIMIT 1', [q]);
      if (appts.length > 0) {
        matchedAppointmentId = appts[0].id;
        const [pts] = await db.execute(
          'SELECT id, patient_id, first_name, last_name, phone, gender, dob FROM patients WHERE id = ? LIMIT 1',
          [appts[0].patient_id]
        );
        if (pts.length > 0) patient = pts[0];
      }
    }

    // Fall back to patient fields
    if (!patient) {
      const [pts] = await db.execute(
        'SELECT id, patient_id, first_name, last_name, phone, gender, dob FROM patients WHERE id=? OR patient_id=? OR phone=? LIMIT 1',
        [q, q, q]
      );
      if (pts.length > 0) patient = pts[0];
    }

    if (!patient) return res.status(404).json({ success: false, message: 'No patient found.' });

    let age = null;
    if (patient.dob) {
      const birth = new Date(patient.dob);
      const today = new Date();
      age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    }

    const [appointments] = await db.execute(
      'SELECT id, appointment_date, appointment_time, status FROM appointments WHERE patient_id = ? ORDER BY appointment_date DESC, appointment_time DESC',
      [patient.id]
    );

    res.json({
      success: true,
      patient: {
        id: patient.id,
        patient_id: patient.patient_id,
        name: `${patient.first_name} ${patient.last_name || ''}`.trim(),
        phone: patient.phone,
        gender: patient.gender,
        age: age !== null ? age : 'N/A',
      },
      appointments,
      matchedAppointmentId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to fetch patient details.' });
  }
});

// POST /api/xrays/upload
router.post('/upload', protect, roleCheck('xray_technician', 'doctor', 'hod'), (req, res, next) => {
  uploadXray.single('xray')(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, error: err.message });
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded.' });
    if (!hasValidMagicBytes(req.file.path, 'image')) {
      deleteFile(req.file.path);
      return res.status(400).json({ success: false, error: 'Invalid image file content.' });
    }

    const { patientId, appointmentId } = req.body;
    if (!patientId) return res.status(400).json({ success: false, error: 'Patient ID is required.' });

    const finalAppointmentId = (appointmentId && appointmentId !== 'null' && appointmentId.trim() !== '')
      ? appointmentId.trim() : null;

    const [result] = await db.execute(
      'INSERT INTO xrays (patient_id, appointment_id, uploaded_by, original_name, stored_name, mime_type, file_size) VALUES (?,?,?,?,?,?,?)',
      [patientId, finalAppointmentId, req.user.user_id, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size]
    );

    res.status(201).json({
      success: true,
      message: 'X-ray uploaded successfully',
      xray: {
        id: result.insertId,
        patientId,
        appointmentId: finalAppointmentId,
        url: getPublicUrl(req.file.filename),
        originalName: req.file.originalname,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to save X-ray.' });
  }
});

// GET /api/xrays/by-patient/:patientId?date=YYYY-MM-DD
// date param filters to only X-rays uploaded on that date (used by casesheet)
router.get('/by-patient/:patientId', protect, async (req, res) => {
  const param = req.params.patientId;
  const { date } = req.query; // optional — if provided, filter by upload date

  try {
    const [patients] = await db.execute(
      'SELECT id FROM patients WHERE id=? OR patient_id=? LIMIT 1',
      [param, param]
    );
    const realId = patients.length > 0 ? patients[0].id : param;

    let sql = `
      SELECT x.id, x.original_name, x.stored_name, x.mime_type, x.file_size,
             x.uploaded_at, x.appointment_id, x.patient_id,
             a.appointment_date, a.appointment_time
      FROM xrays x
      LEFT JOIN appointments a ON x.appointment_id = a.id
      WHERE x.patient_id = ?`;
    const params = [realId];

    if (date) {
      sql += ' AND DATE(x.uploaded_at) = ?';
      params.push(date);
    }

    sql += ' ORDER BY x.uploaded_at DESC';

    const [xrays] = await db.execute(sql, params);

    const xraysWithUrls = xrays.map(x => ({
      ...x,
      url: getPublicUrl(x.stored_name),
    }));

    res.json({ success: true, xrays: xraysWithUrls });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to fetch X-rays.' });
  }
});

module.exports = router;
