const db = require('../config/db');

/*
  DB migration (run once):

  CREATE TABLE consulting_requests (
    id               INT AUTO_INCREMENT PRIMARY KEY,
    sent_by_name     VARCHAR(255) NOT NULL,
    target_role      ENUM('doctor','hod') NOT NULL,
    patient_name     VARCHAR(255),
    patient_id       VARCHAR(50),
    casesheet_label  VARCHAR(100),
    question         TEXT NOT NULL,
    reply            TEXT,
    replied_by_name  VARCHAR(255),
    status           ENUM('pending','replied') DEFAULT 'pending',
    created_at       DATETIME DEFAULT NOW(),
    replied_at       DATETIME,
    INDEX idx_target (target_role),
    INDEX idx_sender (sent_by_name)
  );
*/

/* POST /api/consulting/send  — PROTECTED (now that Intermediate OP has a real login,
   sender identity comes from the JWT instead of a client-supplied name)
   Body: { target_role, patient_name, patient_id, casesheet_label, case_sheet_id, question }
*/
const sendRequest = async (req, res) => {
  try {
    const { target_role, patient_name, patient_id, casesheet_label, case_sheet_id, question } = req.body;

    if (!target_role || !question) {
      return res.status(400).json({ success: false, message: 'target_role and question are required' });
    }
    if (!['doctor', 'hod'].includes(target_role)) {
      return res.status(400).json({ success: false, message: 'target_role must be doctor or hod' });
    }

    const [[senderRow]] = await db.query(
      'SELECT name FROM doctors WHERE user_id = ?',
      [req.user.user_id]
    );
    const sent_by_name = senderRow?.name || req.user.role.toUpperCase();

    const [result] = await db.query(
      `INSERT INTO consulting_requests
         (case_sheet_id, sent_by_user_id, sent_by_name, target_role, patient_name, patient_id, casesheet_label, question, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())`,
      [case_sheet_id || null, req.user.user_id, sent_by_name, target_role, patient_name || null, patient_id || null, casesheet_label || null, question.trim()]
    );

    const [[row]] = await db.query(
      'SELECT id, created_at FROM consulting_requests WHERE id = ?',
      [result.insertId]
    );

    res.json({ success: true, id: row.id, created_at: row.created_at });
  } catch (err) {
    console.error('consultingController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/consulting/my-requests  — PROTECTED
   Returns all requests sent by the logged-in user.
*/
const getMyRequests = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, target_role, patient_name, patient_id, casesheet_label, question,
              reply, replied_by_name, status, created_at, replied_at
       FROM consulting_requests
       WHERE sent_by_user_id = ?
       ORDER BY created_at DESC`,
      [req.user.user_id]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('consultingController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/consulting/inbox  — PROTECTED
   Returns requests sent to the logged-in user's role (doctor or hod).
*/
const getInbox = async (req, res) => {
  try {
    const role = req.user.role;
    if (!['doctor', 'hod'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const [rows] = await db.query(
      `SELECT id, sent_by_name, target_role, patient_name, patient_id, casesheet_label, question,
              reply, replied_by_name, status, created_at, replied_at
       FROM consulting_requests
       WHERE target_role = ?
       ORDER BY created_at DESC`,
      [role]
    );

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('consultingController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* PUT /api/consulting/reply/:id  — PROTECTED
   Body: { reply }
*/
const replyToRequest = async (req, res) => {
  try {
    if (!['doctor', 'hod'].includes(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const { id } = req.params;
    const { reply } = req.body;

    if (!reply || !reply.trim()) {
      return res.status(400).json({ success: false, message: 'reply is required' });
    }

    const [[existing]] = await db.query(
      'SELECT id, status FROM consulting_requests WHERE id = ?',
      [id]
    );
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    // Resolve replier name from doctors table
    const [[doctorRow]] = await db.query(
      'SELECT name FROM doctors WHERE user_id = ?',
      [req.user.user_id]
    );
    const replied_by_name = doctorRow?.name || req.user.role.toUpperCase();

    await db.query(
      `UPDATE consulting_requests
       SET reply = ?, replied_by_name = ?, status = 'replied', replied_at = NOW()
       WHERE id = ?`,
      [reply.trim(), replied_by_name, id]
    );

    res.json({ success: true, message: 'Reply sent', replied_by_name });
  } catch (err) {
    console.error('consultingController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/* GET /api/consulting/pending-count  — PROTECTED
   Returns count of pending requests addressed to this role (for sidebar badge).
*/
const getPendingCount = async (req, res) => {
  try {
    const role = req.user.role;
    if (!['doctor', 'hod'].includes(role)) {
      return res.json({ success: true, count: 0 });
    }

    const [[row]] = await db.query(
      `SELECT COUNT(*) AS count FROM consulting_requests WHERE target_role = ? AND status = 'pending'`,
      [role]
    );

    res.json({ success: true, count: row.count });
  } catch (err) {
    console.error('consultingController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { sendRequest, getMyRequests, getInbox, replyToRequest, getPendingCount };
