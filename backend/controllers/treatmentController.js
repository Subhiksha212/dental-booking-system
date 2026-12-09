const db = require('../config/db');

/* POST /api/treatment/start
   Body: { appointment_id, patient_id, patient_name, casesheet_label }
   Idempotent — returns existing session if one already exists for this appointment.
*/
const startSession = async (req, res) => {
  try {
    const { appointment_id, patient_id, patient_name, casesheet_label } = req.body;
    const junior_doctor_user_id = req.user.user_id;

    if (!appointment_id) {
      return res.status(400).json({ success: false, message: 'appointment_id is required' });
    }

    // Check existing session
    const [[existing]] = await db.query(
      'SELECT id, started_at, completed_at, duration_seconds, status FROM treatment_sessions WHERE appointment_id = ?',
      [appointment_id]
    );

    if (existing) {
      // If already completed, do NOT overwrite — return as-is
      return res.json({
        success: true,
        session: {
          id: existing.id,
          started_at: existing.started_at,
          completed_at: existing.completed_at,
          duration_seconds: existing.duration_seconds,
          status: existing.status,
        },
        resumed: true,
      });
    }

    // New session
    const [result] = await db.query(
      `INSERT INTO treatment_sessions
         (appointment_id, patient_id, patient_name, casesheet_label, junior_doctor_user_id, started_at, status)
       VALUES (?, ?, ?, ?, ?, NOW(), 'in_progress')`,
      [appointment_id, patient_id || 0, patient_name || null, casesheet_label || null, junior_doctor_user_id]
    );

    const [[row]] = await db.query(
      'SELECT id, started_at FROM treatment_sessions WHERE id = ?',
      [result.insertId]
    );

    res.json({
      success: true,
      session: { id: row.id, started_at: row.started_at, status: 'in_progress' },
      resumed: false,
    });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/treatment/active/:appointmentId
   Returns the session (in_progress or completed) for this appointment, or null.
*/
const getSession = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const [[row]] = await db.query(
      'SELECT id, started_at, completed_at, duration_seconds, status FROM treatment_sessions WHERE appointment_id = ?',
      [appointmentId]
    );
    res.json({ success: true, session: row || null });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* PUT /api/treatment/complete/:appointmentId
   Marks session as completed, records end time and duration.
*/
const completeSession = async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const [[session]] = await db.query(
      'SELECT id, started_at, status FROM treatment_sessions WHERE appointment_id = ?',
      [appointmentId]
    );

    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    if (session.status === 'completed') {
      return res.json({ success: true, message: 'Already completed', alreadyDone: true });
    }

    await db.query(
      `UPDATE treatment_sessions
       SET completed_at = NOW(),
           duration_seconds = TIMESTAMPDIFF(SECOND, started_at, NOW()),
           status = 'completed'
       WHERE id = ?`,
      [session.id]
    );

    const [[updated]] = await db.query(
      'SELECT completed_at, duration_seconds FROM treatment_sessions WHERE id = ?',
      [session.id]
    );

    res.json({
      success: true,
      completed_at: updated.completed_at,
      duration_seconds: updated.duration_seconds,
    });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/treatment/history
   Returns all treatment sessions for the logged-in junior doctor, newest first.
*/
const getHistory = async (req, res) => {
  try {
    const junior_doctor_user_id = req.user.user_id;

    const [rows] = await db.query(
      `SELECT id, appointment_id, patient_id, patient_name, casesheet_label,
              started_at, completed_at, duration_seconds, status
       FROM treatment_sessions
       WHERE junior_doctor_user_id = ?
       ORDER BY started_at DESC`,
      [junior_doctor_user_id]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/treatment/hod/all
   HOD-only: returns all sessions across all junior doctors, with user email as identifier.
   Supports ?from_date=YYYY-MM-DD&to_date=YYYY-MM-DD&user_id=N filters.
*/
const hodGetAll = async (req, res) => {
  try {
    const { from_date, to_date, user_id } = req.query;

    let where = 'WHERE 1=1';
    const params = [];

    if (from_date) { where += ' AND DATE(ts.started_at) >= ?'; params.push(from_date); }
    if (to_date)   { where += ' AND DATE(ts.started_at) <= ?'; params.push(to_date); }
    if (user_id)   { where += ' AND ts.junior_doctor_user_id = ?'; params.push(user_id); }

    const [rows] = await db.query(
      `SELECT ts.id, ts.appointment_id, ts.patient_id, ts.patient_name, ts.casesheet_label,
              ts.started_at, ts.completed_at, ts.duration_seconds, ts.status,
              u.email AS junior_email,
              COALESCE(d.name, u.email) AS junior_name
       FROM treatment_sessions ts
       LEFT JOIN users u ON u.id = ts.junior_doctor_user_id
       LEFT JOIN doctors d ON d.user_id = ts.junior_doctor_user_id
       ${where}
       ORDER BY ts.started_at DESC`,
      params
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/treatment/hod/doctors
   Returns distinct junior doctors who have sessions — for the filter dropdown.
*/
const hodGetDoctors = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT DISTINCT ts.junior_doctor_user_id AS user_id,
              COALESCE(d.name, u.email) AS name
       FROM treatment_sessions ts
       LEFT JOIN users u ON u.id = ts.junior_doctor_user_id
       LEFT JOIN doctors d ON d.user_id = ts.junior_doctor_user_id
       ORDER BY name`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('treatmentController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { startSession, getSession, completeSession, getHistory, hodGetAll, hodGetDoctors };
