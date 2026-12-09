const db = require('../config/db');
const { invalidateCachePrefix, getCached, setCached } = require('../utils/cache');

// GET /api/hod/casesheets/pending-count
const getPendingCount = async (_req, res) => {
  try {
    const [[{ count }]] = await db.query(`
      SELECT COUNT(*) AS count
      FROM case_sheets cs
      JOIN doctors d ON cs.doctor_id = d.id
      JOIN users u   ON d.user_id    = u.id
      WHERE cs.status = 'Waiting' AND u.role != 'junior_resident'
    `);
    res.json({ success: true, count: Number(count) });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/doctors-list
const getDoctorsList = async (_req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, name FROM doctors WHERE is_active = TRUE ORDER BY name'
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/appointments?doctor_id=&from_date=&to_date=
const getHodAppointments = async (req, res) => {
  try {
    const { doctor_id, from_date, to_date, all_statuses } = req.query;

    if (!doctor_id || !from_date || !to_date) {
      return res.status(400).json({ success: false, message: 'doctor_id, from_date and to_date are required' });
    }

    // Appointment Transfer reuses this endpoint and needs only transferable
    // (non-terminal) appointments, so the status filter stays the default.
    const statusFilter = all_statuses === 'true' ? '' : `AND a.status NOT IN ('Completed', 'Cancelled', 'No Show')`;

    const [rows] = await db.query(`
      SELECT
        a.id                                                        AS appointmentId,
        p.patient_id                                                AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))       AS patientName,
        p.phone,
        COALESCE(
          cs.chief_complaint,
          (SELECT GROUP_CONCAT(ac.custom_text SEPARATOR ', ')
           FROM appointment_complaints ac WHERE ac.appointment_id = a.id)
        )                                                           AS chiefComplaint,
        a.appointment_time                                          AS timeSlot,
        a.status
      FROM appointments a
      JOIN patients p          ON a.patient_id = p.id
      LEFT JOIN case_sheets cs ON cs.appointment_id = a.id
      WHERE a.doctor_id = ?
        AND a.appointment_date BETWEEN ? AND ?
        ${statusFilter}
      ORDER BY a.appointment_date DESC, a.appointment_time ASC
    `, [doctor_id, from_date, to_date]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/my-appointments
const getHodMyAppointments = async (req, res) => {
  try {
    const [[doctor]] = await db.query(
      'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
      [req.user.user_id]
    );

    if (!doctor) return res.json({ success: true, data: [] });

    const [rows] = await db.query(`
      SELECT
        a.id                                    AS appointmentId,
        a.patient_id                            AS patientId,
        CONCAT(p.first_name, ' ', p.last_name)  AS patientName,
        p.phone,
        a.appointment_date                      AS appointmentDate,
        a.appointment_time                      AS appointmentTime,
        a.status
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      WHERE a.doctor_id = ?
      ORDER BY a.appointment_date DESC, a.appointment_time ASC
    `, [doctor.id]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/hod/transfer
const createTransfer = async (req, res) => {
  try {
    const { from_doctor_id, to_doctor_id, appointment_ids } = req.body;

    if (!to_doctor_id || !Array.isArray(appointment_ids) || appointment_ids.length === 0) {
      return res.status(400).json({ success: false, message: 'to_doctor_id and appointment_ids are required' });
    }

    for (const appointmentId of appointment_ids) {
      const [[appt]] = await db.query(
        'SELECT patient_id FROM appointments WHERE id = ?',
        [appointmentId]
      );
      if (!appt) continue;

      await db.query(`
        INSERT INTO patient_transfers (appointment_id, patient_id, from_doctor_id, to_doctor_id, status)
        VALUES (?, ?, ?, ?, 'Pending')
      `, [appointmentId, appt.patient_id, from_doctor_id || null, to_doctor_id]);

      await db.query(
        'UPDATE appointments SET doctor_id = ? WHERE id = ?',
        [to_doctor_id, appointmentId]
      );
    }

    res.json({ success: true, message: 'Transfer successful' });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/patients — today's scheduled patients for the HOD (as doctor)
const getHodPatients = async (req, res) => {
  try {
    const [[doctor]] = await db.query(
      'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
      [req.user.user_id]
    );
    if (!doctor) return res.json({ success: true, data: [] });

    const today = new Date().toLocaleDateString('en-CA'); // local date as YYYY-MM-DD

    const [rows] = await db.query(`
      SELECT
        a.id                                   AS appointmentId,
        p.patient_id                           AS patientId,
        p.first_name                           AS firstName,
        p.last_name                            AS lastName,
        p.phone,
        a.appointment_time                     AS timeSlot,
        a.status,
        cs.chief_complaint                     AS chiefComplaint,
        cs.id                                  AS caseSheetId
      FROM appointments a
      JOIN patients p          ON a.patient_id    = p.id
      LEFT JOIN case_sheets cs ON cs.appointment_id = a.id
      WHERE a.doctor_id = ?
        AND a.appointment_date = ?
      ORDER BY a.appointment_time ASC
    `, [doctor.id, today]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/casesheets
const getCasesheets = async (_req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        cs.id                                   AS caseSheetId,
        d.name                                  AS doctorName,
        p.patient_id                            AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))  AS patientName,
        cs.consultation_date                                   AS dateOfVisit,
        cs.chief_complaint                      AS chiefComplaint,
        p3.treatment_plan                       AS treatmentPlan,
        pr.id                                   AS prescriptionId,
        cs.status,
        cs.redo_reason                          AS redoReason
      FROM case_sheets cs
      JOIN doctors d    ON cs.doctor_id = d.id
      JOIN patients p   ON cs.patient_id = p.id
      JOIN users u      ON d.user_id    = u.id
      LEFT JOIN case_sheet_page3 p3 ON p3.case_sheet_id = cs.id
      LEFT JOIN prescriptions pr    ON pr.case_sheet_id = cs.id
      WHERE cs.status != 'Forwarded' AND u.role != 'junior_resident'
      ORDER BY cs.created_at DESC
    `);

    const statusMap = { Waiting: 'Pending', Approved: 'Approved', Redo: 'Redo Requested', Completed: 'Completed' };
    const data = rows.map((r, i) => ({
      ...r,
      sno: i + 1,
      status: statusMap[r.status] || r.status,
    }));

    res.json({ success: true, data });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/hod/casesheets/:id/status
const updateCasesheetStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, redo_reason } = req.body;

    const dbStatusMap = { Approved: 'Approved', 'Redo Requested': 'Redo' };
    const dbStatus = dbStatusMap[status];
    if (!dbStatus) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const [result] = await db.query(
      'UPDATE case_sheets SET status = ?, redo_reason = ? WHERE id = ?',
      [dbStatus, redo_reason || null, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Casesheet not found' });
    }
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_home:');

    res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/reports
const getHodReports = async (_req, res) => {
  try {
    const cacheKey = 'hod:reports';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [
      [[{ totalPatients }]],
      [[{ totalAppointments }]],
      [[{ totalDoctors }]],
      [genderCount],
      [appointmentStatus],
      [doctorSummary],
    ] = await Promise.all([
      db.query('SELECT COUNT(*) AS totalPatients FROM patients'),
      db.query('SELECT COUNT(*) AS totalAppointments FROM appointments'),
      db.query('SELECT COUNT(*) AS totalDoctors FROM doctors WHERE is_active = TRUE'),
      db.query('SELECT gender, COUNT(*) AS count FROM patients GROUP BY gender'),
      db.query('SELECT status, COUNT(*) AS count FROM appointments GROUP BY status'),
      db.query(`
        SELECT
          d.name                                                            AS doctor,
          COUNT(a.id)                                                       AS totalAppointments,
          SUM(CASE WHEN p.gender = 'Male'   THEN 1 ELSE 0 END)             AS male,
          SUM(CASE WHEN p.gender = 'Female' THEN 1 ELSE 0 END)             AS female,
          SUM(CASE WHEN p.gender = 'Others' OR p.gender IS NULL THEN 1 ELSE 0 END) AS others,
          SUM(CASE WHEN a.status = 'Scheduled'  THEN 1 ELSE 0 END)         AS scheduled,
          SUM(CASE WHEN a.status = 'Completed'  THEN 1 ELSE 0 END)         AS completed,
          SUM(CASE WHEN a.status = 'Cancelled'  THEN 1 ELSE 0 END)         AS cancelled,
          SUM(CASE WHEN a.status = 'No Show'    THEN 1 ELSE 0 END)         AS noShow,
          SUM(CASE WHEN a.status = 'Pending Doctor Approval' THEN 1 ELSE 0 END) AS pending
        FROM doctors d
        LEFT JOIN appointments a ON d.id = a.doctor_id
        LEFT JOIN patients p     ON a.patient_id = p.id
        WHERE d.is_active = TRUE
        GROUP BY d.id, d.name
        ORDER BY d.name
      `),
    ]);

    const data = {
      totalPatients: Number(totalPatients) || 0,
      totalAppointments: Number(totalAppointments) || 0,
      totalDoctors: Number(totalDoctors) || 0,
      genderCount,
      appointmentStatus,
      doctorSummary,
    };
    setCached(cacheKey, data, 15000);

    res.json({ success: true, data });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/hod/forwarded-patients — casesheets an Intermediate OP has
// forwarded to the HOD for review/action.
const getForwardedPatients = async (req, res) => {
  try {
    const [[doctor]] = await db.query(
      'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
      [req.user.user_id]
    );
    if (!doctor) return res.json({ success: true, data: [] });

    const [rows] = await db.query(`
      SELECT
        pf.id                                                 AS id,
        pf.case_sheet_id                                      AS caseSheetId,
        p.patient_id                                          AS patientId,
        CONCAT(p.first_name, ' ', COALESCE(p.last_name, ''))  AS name,
        p.phone                                               AS phone,
        pf.chief_complaint                                    AS chiefComplaint,
        pf.forwarded_at                                       AS forwardedDate,
        COALESCE(fd.name, 'Intermediate OP')                  AS forwardedBy,
        pf.reason                                             AS reason,
        pf.status                                              AS status
      FROM patient_forwards pf
      JOIN patients p             ON pf.patient_id = p.id
      LEFT JOIN doctors fd        ON fd.user_id = pf.forwarded_by_user_id
      WHERE pf.to_doctor_id = ?
      ORDER BY pf.forwarded_at DESC
    `, [doctor.id]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/hod/forwarded-patients/:id/status — Body: { status: 'Reviewed'|'Completed' }
// Lets the HOD track their own progress on a forward; does not touch the
// underlying casesheet in any way.
const updateForwardStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Reviewed', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be Reviewed or Completed' });
    }

    const [[doctor]] = await db.query(
      'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
      [req.user.user_id]
    );
    if (!doctor) return res.status(404).json({ success: false, message: 'HOD not found' });

    const [result] = await db.query(
      'UPDATE patient_forwards SET status = ? WHERE id = ? AND to_doctor_id = ?',
      [status, id, doctor.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Forwarded record not found' });
    }

    res.json({ success: true, message: 'Forward status updated' });
  } catch (err) {
    console.error('hodController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getPendingCount, getDoctorsList, getHodAppointments, getHodMyAppointments, createTransfer, getCasesheets, updateCasesheetStatus, getHodPatients, getHodReports, getForwardedPatients, updateForwardStatus };
