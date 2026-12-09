const path = require('path');
const db = require('../config/db');
const { isValidDateString, isPastDate } = require('../utils/timeUtils');
const { invalidateCachePrefix } = require('../utils/cache');

const getDoctorId = async (userId) => {
  const [[row]] = await db.query(
    'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
    [userId]
  );
  return row ? row.id : null;
};

// GET /api/junior/patients — shared hospital-wide queue of unclaimed
// first-time bookings (doctor_id IS NULL, no casesheet started yet).
// Any junior resident can see and claim any of these.
const getNewPatients = async (_req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        a.id                                   AS appointmentId,
        p.id                                   AS patientDbId,
        p.patient_id                           AS patientId,
        p.first_name                           AS firstName,
        p.last_name                            AS lastName,
        p.phone,
        a.appointment_date                     AS appointment_date,
        a.appointment_time                     AS appointment_time,
        a.status,
        (SELECT GROUP_CONCAT(ac.custom_text SEPARATOR ', ')
         FROM appointment_complaints ac WHERE ac.appointment_id = a.id) AS chiefComplaint
      FROM appointments a
      JOIN patients p          ON a.patient_id = p.id
      LEFT JOIN case_sheets cs ON cs.appointment_id = a.id
      WHERE a.doctor_id IS NULL
        AND cs.id IS NULL
        AND a.status NOT IN ('Cancelled', 'No Show')
      ORDER BY a.appointment_date ASC, a.appointment_time ASC
    `);

    const data = rows.map((r) => ({
      appointmentId: r.appointmentId,
      patientDbId: r.patientDbId,
      patientId: r.patientId,
      patientName: `${r.firstName} ${r.lastName || ''}`.trim(),
      phone: r.phone,
      appointment_date: r.appointment_date,
      appointment_time: r.appointment_time,
      status: r.status,
      chiefComplaint: r.chiefComplaint,
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/junior/followups — upcoming next-visit-date follow-ups for
// casesheets this junior owns.
const getFollowups = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.json({ success: true, data: [] });

    const [rows] = await db.query(`
      SELECT
        cs.id                                                 AS id,
        p.patient_id                                          AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))  AS patientName,
        cs.chief_complaint                                    AS reason,
        cs.consultation_date                                  AS lastVisitDate,
        p3.next_visit_date                                    AS nextVisitDate,
        a2.appointment_time                                   AS timeSlot
      FROM case_sheets cs
      JOIN patients p             ON cs.patient_id = p.id
      JOIN case_sheet_page3 p3    ON p3.case_sheet_id = cs.id
      LEFT JOIN appointments a2   ON a2.patient_id = cs.patient_id
                                  AND a2.doctor_id = cs.doctor_id
                                  AND a2.appointment_date = p3.next_visit_date
      WHERE cs.doctor_id = ?
        AND p3.next_visit_date IS NOT NULL
        AND p3.next_visit_date >= CURDATE()
      ORDER BY p3.next_visit_date ASC
    `, [doctorId]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// 'Approved' means Intermediate approved the intake and sent it back to this
// junior to complete diagnosis/treatment/prescription — not finished yet.
// 'Completed' is the true terminal state, once the junior has done that.
const STATUS_MAP = {
  Waiting: 'submitted',
  Approved: 'complete_requested',
  Completed: 'approved',
  Redo: 'sent_back',
  Forwarded: 'forwarded_to_senior',
};

// GET /api/junior/casesheets — casesheets this junior has created, with
// review status (Waiting/Redo/Forwarded/Approved/Completed) translated into
// the frontend's status vocabulary.
const getCasesheets = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.json({ success: true, data: [] });

    const [rows] = await db.query(`
      SELECT
        cs.id                                                 AS caseSheetId,
        p.patient_id                                          AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))  AS patientName,
        cs.created_at                                         AS submittedAt,
        cs.status                                             AS dbStatus,
        cs.redo_reason                                        AS redoReason,
        d.name                                                AS forwardedToName
      FROM case_sheets cs
      JOIN patients p ON cs.patient_id = p.id
      LEFT JOIN patient_forwards pf ON pf.case_sheet_id = cs.id AND pf.status != 'Completed'
      LEFT JOIN doctors d           ON d.id = pf.to_doctor_id
      WHERE cs.doctor_id = ?
      ORDER BY cs.created_at DESC
    `, [doctorId]);

    const data = rows.map((r) => {
      const status = STATUS_MAP[r.dbStatus] || r.dbStatus;
      let extra = null;
      if (status === 'sent_back' && r.redoReason) extra = { reason: r.redoReason };
      else if (status === 'forwarded_to_senior' && r.forwardedToName) extra = { forwardedTo: r.forwardedToName };
      else if (status === 'complete_requested') {
        extra = { instruction: 'Intake approved. Please add the diagnosis, treatment plan and prescription to complete this case.' };
      }

      return {
        casesheetId: r.caseSheetId,
        patientId: r.patientId,
        patientName: r.patientName,
        submittedAt: r.submittedAt,
        status,
        extra,
      };
    });

    res.json({ success: true, data });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/junior/dashboard — stat tiles for the Junior dashboard landing page
const getDashboardStats = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);

    const [[{ today }]] = await db.query(`
      SELECT COUNT(*) AS today
      FROM appointments a
      LEFT JOIN case_sheets cs ON cs.appointment_id = a.id
      WHERE a.doctor_id IS NULL
        AND cs.id IS NULL
        AND a.appointment_date = CURDATE()
    `);

    const [[{ inProgress }]] = await db.query(
      `SELECT COUNT(*) AS inProgress FROM treatment_sessions WHERE junior_doctor_user_id = ? AND status = 'in_progress'`,
      [req.user.user_id]
    );

    let submitted = 0;
    if (doctorId) {
      const [[row]] = await db.query(
        `SELECT COUNT(*) AS submitted FROM case_sheets WHERE doctor_id = ? AND status = 'Waiting'`,
        [doctorId]
      );
      submitted = row.submitted;
    }

    res.json({
      success: true,
      data: { today: Number(today), inProgress: Number(inProgress), submitted: Number(submitted) },
    });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/junior/casesheets/:id — full casesheet (all pages), same shape
// as Doctor/Intermediate's own readers — no ownership check, since a junior
// may be resuming/viewing/completing their own submission by id.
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

    const [[page1]] = await db.query('SELECT * FROM case_sheet_page1 WHERE case_sheet_id = ?', [id]);
    const [[page2]] = await db.query('SELECT * FROM case_sheet_page2 WHERE case_sheet_id = ?', [id]);
    const [[page3]] = await db.query(
      'SELECT *, DATE_FORMAT(next_visit_date, "%Y-%m-%d") AS next_visit_date FROM case_sheet_page3 WHERE case_sheet_id = ?',
      [id]
    );

    let prescription = null;
    const [[pr]] = await db.query('SELECT * FROM prescriptions WHERE case_sheet_id = ?', [id]);
    if (pr) {
      const [meds] = await db.query('SELECT * FROM prescription_medicines WHERE prescription_id = ? ORDER BY id', [pr.id]);
      prescription = { ...pr, medicines: meds };
    }

    const [images] = await db.query(
      'SELECT id, image_type, file_name, file_path FROM case_sheet_images WHERE case_sheet_id = ? ORDER BY sort_order ASC',
      [id]
    );
    const imagesWithUrls = images.map((img) => ({
      ...img,
      url: `/uploads/${img.image_type}/${path.basename(img.file_path)}`,
    }));

    const consent = (page1 && page1.consent_file_path)
      ? {
          fileName: page1.consent_file_name || path.basename(page1.consent_file_path),
          url: `/uploads/consent/${path.basename(page1.consent_file_path)}`,
        }
      : null;

    res.json({
      success: true,
      data: { ...cs, page1: page1 || null, page2: page2 || null, page3: page3 || null, prescription, images: imagesWithUrls, consent },
    });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/junior/casesheets/:id/complete — after Intermediate has approved
// the plan and the junior has actually performed the treatment: records the
// next visit date (reusing the same auto-booking the Doctor/HOD flow already
// has) and marks the casesheet Completed. Before/after photos are uploaded
// separately via the existing /api/upload/images endpoint.
const completeCasesheet = async (req, res) => {
  try {
    const { id } = req.params;
    const { next_visit_date } = req.body;

    const [[current]] = await db.query('SELECT status FROM case_sheets WHERE id = ?', [id]);
    if (!current) {
      return res.status(404).json({ success: false, message: 'Casesheet not found' });
    }
    if (current.status !== 'Approved') {
      return res.status(400).json({ success: false, message: 'Only an Approved casesheet can be completed' });
    }

    if (next_visit_date) {
      if (!isValidDateString(next_visit_date)) {
        return res.status(400).json({ success: false, message: 'Invalid next_visit_date format. Use YYYY-MM-DD' });
      }
      if (isPastDate(next_visit_date)) {
        return res.status(400).json({ success: false, message: 'next_visit_date cannot be in the past' });
      }

      await db.query(
        `INSERT INTO case_sheet_page3 (case_sheet_id, next_visit_date)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE next_visit_date = VALUES(next_visit_date)`,
        [id, next_visit_date]
      );

      const [[cs]] = await db.query('SELECT patient_id, doctor_id FROM case_sheets WHERE id = ?', [id]);
      if (cs) {
        const [[existing]] = await db.query(
          'SELECT id FROM appointments WHERE patient_id = ? AND doctor_id = ? AND appointment_date = ?',
          [cs.patient_id, cs.doctor_id, next_visit_date]
        );
        if (!existing) {
          await db.query(
            `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status)
             VALUES (?, ?, ?, '09:00:00', 'Scheduled')`,
            [cs.patient_id, cs.doctor_id, next_visit_date]
          );
        }
      }
    }

    await db.query(`UPDATE case_sheets SET status = 'Completed' WHERE id = ?`, [id]);
    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('charts:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_home:');

    res.json({ success: true, message: 'Case marked as completed' });
  } catch (err) {
    console.error('juniorController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getNewPatients, getFollowups, getCasesheets, getDashboardStats, getCasesheetById, completeCasesheet };
