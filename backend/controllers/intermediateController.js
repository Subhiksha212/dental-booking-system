const path = require('path');
const db = require('../config/db');

// GET /api/intermediate/pending — casesheets hospital-wide awaiting review
// (submitted by a Junior Resident, status still 'Waiting').
const getPending = async (_req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        cs.id                                                 AS casesheetId,
        p.patient_id                                          AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))  AS patientName,
        d.name                                                AS submittedBy,
        cs.created_at                                         AS submittedAt,
        cs.status                                             AS status
      FROM case_sheets cs
      JOIN patients p ON cs.patient_id = p.id
      JOIN doctors  d ON cs.doctor_id  = d.id
      JOIN users    u ON d.user_id     = u.id
      WHERE cs.status = 'Waiting' AND u.role = 'junior_resident'
      ORDER BY cs.created_at ASC
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/intermediate/casesheets/:id — full casesheet (all pages), same
// shape as the Doctor dashboard's own casesheet reader — no ownership
// check, since any Intermediate OP can review any junior's submission.
const getCasesheetById = async (req, res) => {
  try {
    const { id } = req.params;

    const [[cs]] = await db.query(`
      SELECT cs.*,
        p.patient_id AS formatted_patient_id,
        p.first_name, p.last_name, p.phone, p.gender, p.dob,
        p.door_no, p.street, p.city, p.state, p.postal_code, p.country,
        u.email,
        d.name AS doctorName
      FROM case_sheets cs
      JOIN patients p ON cs.patient_id = p.id
      JOIN doctors  d ON cs.doctor_id  = d.id
      LEFT JOIN users u ON p.user_id = u.id
      WHERE cs.id = ?
    `, [id]);

    if (!cs) return res.status(404).json({ success: false, message: 'Casesheet not found' });

    const [
      [[page1]],
      [[page2]],
      [[page3]],
      [hospitalizations],
      [surgeries],
      [imageRows],
      [[pr]],
    ] = await Promise.all([
      db.query('SELECT * FROM case_sheet_page1 WHERE case_sheet_id = ?', [id]),
      db.query('SELECT * FROM case_sheet_page2 WHERE case_sheet_id = ?', [id]),
      db.query(
        'SELECT *, DATE_FORMAT(next_visit_date, "%Y-%m-%d") AS next_visit_date FROM case_sheet_page3 WHERE case_sheet_id = ?',
        [id]
      ),
      db.query('SELECT * FROM case_sheet_hospitalizations WHERE case_sheet_id = ?', [id]),
      db.query('SELECT * FROM case_sheet_surgeries WHERE case_sheet_id = ?', [id]),
      db.query(
        'SELECT id, image_type, file_name, file_path FROM case_sheet_images WHERE case_sheet_id = ? ORDER BY sort_order ASC',
        [id]
      ),
      db.query('SELECT * FROM prescriptions WHERE case_sheet_id = ?', [id]),
    ]);
    const images = imageRows.map(img => ({
      id: img.id,
      image_type: img.image_type,
      file_name: img.file_name,
      url: `/uploads/${img.image_type}/${path.basename(img.file_path)}`,
    }));

    const consent = (page1 && page1.consent_file_path)
      ? {
          fileName: page1.consent_file_name || path.basename(page1.consent_file_path),
          url: `/uploads/consent/${path.basename(page1.consent_file_path)}`,
        }
      : null;

    let prescription = null;
    if (pr) {
      const [meds] = await db.query('SELECT * FROM prescription_medicines WHERE prescription_id = ? ORDER BY id', [pr.id]);
      prescription = { ...pr, medicines: meds };
    }

    res.json({
      success: true,
      data: { ...cs, page1: page1 || null, page2: page2 || null, page3: page3 || null, hospitalizations, surgeries, images, consent, prescription },
    });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/intermediate/doctors — forward/consult target picker. Only
// actual Doctors and the HOD are valid hand-off targets, not other
// juniors/intermediates.
const getDoctors = async (_req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT d.id, d.name, d.specialization, u.role
      FROM doctors d
      JOIN users u ON u.id = d.user_id
      WHERE d.is_active = TRUE AND u.role IN ('doctor', 'hod')
      ORDER BY d.name
    `);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/intermediate/casesheets/:id/approve — final approval, no
// further Doctor/HOD sign-off required.
const approveCasesheet = async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await db.query(`UPDATE case_sheets SET status = 'Approved', redo_reason = NULL WHERE id = ?`, [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Casesheet not found' });
    }
    res.json({ success: true, message: 'Casesheet approved' });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/intermediate/casesheets/:id/sendback — returns it to the
// Junior with a reason, reusing the same Redo mechanism the existing
// Doctor->HOD flow already uses (savePage3/upsertPrescription flip it
// back to 'Waiting' automatically once resubmitted).
const sendBackCasesheet = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: 'reason is required' });
    }

    const [result] = await db.query(`UPDATE case_sheets SET status = 'Redo', redo_reason = ? WHERE id = ?`, [reason.trim(), id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Casesheet not found' });
    }
    res.json({ success: true, message: 'Casesheet sent back to junior' });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/intermediate/casesheets/:id/forward — hands the casesheet to a
// named Doctor/HOD via patient_forwards; case_sheets.status becomes
// 'Forwarded' so the Junior sees it's been handed off.
const forwardCasesheet = async (req, res) => {
  try {
    const { id } = req.params;
    const { to_doctor_id, reason } = req.body;

    if (!to_doctor_id) {
      return res.status(400).json({ success: false, message: 'to_doctor_id is required' });
    }

    const [[cs]] = await db.query(
      'SELECT patient_id, appointment_id, doctor_id, chief_complaint FROM case_sheets WHERE id = ?',
      [id]
    );
    if (!cs) return res.status(404).json({ success: false, message: 'Casesheet not found' });

    await db.query(
      `INSERT INTO patient_forwards
         (case_sheet_id, appointment_id, patient_id, from_doctor_id, to_doctor_id, forwarded_by_user_id, chief_complaint, reason, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
      [id, cs.appointment_id, cs.patient_id, cs.doctor_id, to_doctor_id, req.user.user_id, cs.chief_complaint, reason || null]
    );

    await db.query(`UPDATE case_sheets SET status = 'Forwarded' WHERE id = ?`, [id]);

    res.json({ success: true, message: 'Casesheet forwarded' });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/intermediate/dashboard — stat tiles for the landing page
const getDashboardStats = async (req, res) => {
  try {
    const [
      [[{ pending }]],
      [[{ forwarded }]],
      [[{ consulting }]],
    ] = await Promise.all([
      db.query(`
        SELECT COUNT(*) AS pending
        FROM case_sheets cs
        JOIN doctors d ON cs.doctor_id = d.id
        JOIN users u   ON d.user_id    = u.id
        WHERE cs.status = 'Waiting' AND u.role = 'junior_resident'
      `),
      db.query(
        `SELECT COUNT(*) AS forwarded FROM patient_forwards WHERE forwarded_by_user_id = ?`,
        [req.user.user_id]
      ),
      db.query(
        `SELECT COUNT(*) AS consulting FROM consulting_requests WHERE sent_by_user_id = ? AND status = 'pending'`,
        [req.user.user_id]
      ),
    ]);

    res.json({
      success: true,
      data: { pending: Number(pending), forwarded: Number(forwarded), consulting: Number(consulting) },
    });
  } catch (err) {
    console.error('intermediateController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getPending,
  getCasesheetById,
  getDoctors,
  approveCasesheet,
  sendBackCasesheet,
  forwardCasesheet,
  getDashboardStats,
};
