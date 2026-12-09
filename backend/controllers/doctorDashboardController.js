const db = require('../config/db');
const { ensureCasesheetAccess } = require('../utils/ownership');
const { getCached, setCached } = require('../utils/cache');

const DEFAULT_PAGE_LIMIT = 20;
const MAX_PAGE_LIMIT = 100;

const parsePagination = (query = {}) => {
  const rawPage = query.page;
  const rawLimit = query.limit;
  let page = 1;
  let limit = DEFAULT_PAGE_LIMIT;

  if (rawPage !== undefined && rawPage !== '') {
    if (!/^\d+$/.test(String(rawPage)) || Number(rawPage) < 1) {
      return { error: 'page must be a positive integer' };
    }
    page = Number(rawPage);
  }
  if (rawLimit !== undefined && rawLimit !== '') {
    if (!/^\d+$/.test(String(rawLimit)) || Number(rawLimit) < 1) {
      return { error: 'limit must be a positive integer' };
    }
    limit = Math.min(MAX_PAGE_LIMIT, Number(rawLimit));
  }

  return { page, limit, offset: (page - 1) * limit };
};

const getDoctorId = async (userId) => {
  const cacheKey = `doctor_id_by_user:${userId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;
  const [[doctor]] = await db.query(
    'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
    [userId]
  );
  if (doctor?.id) setCached(cacheKey, doctor.id, 60000);
  return doctor ? doctor.id : null;
};

// GET /api/doctor/home
const getDoctorHome = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const cacheKey = `doctor_home:${doctorId}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [
      [[doctor]],
      [[stats]],
      [genderRows],
      [visitRows],
      [[referralRow]],
      [categoryRows],
      [monthlyRows],
    ] = await Promise.all([
      db.query(`
        SELECT d.name, dep.name AS department
        FROM doctors d
        LEFT JOIN departments dep ON d.department_id = dep.id
        WHERE d.id = ?
      `, [doctorId]),
      db.query(`
        SELECT
          COUNT(*) AS total_patients,
          COALESCE(SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved,
          COALESCE(SUM(CASE WHEN status = 'Redo'     THEN 1 ELSE 0 END), 0) AS redo
        FROM case_sheets
        WHERE doctor_id = ?
      `, [doctorId]),
      db.query(`
        SELECT p.gender, COUNT(*) AS count
        FROM case_sheets cs
        JOIN patients p ON cs.patient_id = p.id
        WHERE cs.doctor_id = ?
        GROUP BY p.gender
      `, [doctorId]),
      db.query(`
        SELECT patient_id, COUNT(*) AS visit_count
        FROM case_sheets
        WHERE doctor_id = ?
        GROUP BY patient_id
      `, [doctorId]),
      db.query(`
        SELECT
          COALESCE(SUM(CASE WHEN referred_in  = 1 THEN 1 ELSE 0 END), 0) AS referred_in,
          COALESCE(SUM(CASE WHEN referred_out = 1 THEN 1 ELSE 0 END), 0) AS referred_out,
          SUM(CASE WHEN COALESCE(referred_in, 0) = 0 AND COALESCE(referred_out, 0) = 0 THEN 1 ELSE 0 END) AS direct_walkin,
          COUNT(*) AS total
        FROM case_sheets WHERE doctor_id = ?
      `, [doctorId]),
      db.query(`
        SELECT type_of_case AS name, COUNT(*) AS value
        FROM case_sheets WHERE doctor_id = ?
        GROUP BY type_of_case
      `, [doctorId]),
      db.query(`
        SELECT DATE_FORMAT(appointment_date, '%b') AS month,
               MONTH(appointment_date) AS month_num,
               COUNT(*) AS patients
        FROM appointments
        WHERE doctor_id = ?
          AND appointment_date >= DATE_FORMAT(CURRENT_DATE(), '%Y-01-01')
          AND appointment_date < DATE_ADD(DATE_FORMAT(CURRENT_DATE(), '%Y-01-01'), INTERVAL 1 YEAR)
        GROUP BY month_num, month
        ORDER BY month_num
      `, [doctorId]),
    ]);

    const genderMap = { Male: 0, Female: 0, Other: 0 };
    genderRows.forEach(r => {
      const g = r.gender || 'Other';
      if (g === 'Male') genderMap.Male = Number(r.count);
      else if (g === 'Female') genderMap.Female = Number(r.count);
      else genderMap.Other += Number(r.count);
    });

    const newPatients = visitRows.filter(r => Number(r.visit_count) === 1).length;
    const oldPatients = visitRows.filter(r => Number(r.visit_count) > 1).length;

    const referredIn  = Number(referralRow.referred_in)  || 0;
    const referredOut = Number(referralRow.referred_out) || 0;
    const directWalkin = referralRow.direct_walkin != null
      ? Number(referralRow.direct_walkin)
      : Math.max(0, (Number(referralRow.total) || 0) - referredIn - referredOut);

    const payload = {
      doctor: doctor || {},
      stats: {
        total_patients: Number(stats.total_patients) || 0,
        new_patients:   newPatients,
        old_patients:   oldPatients,
        male:           genderMap.Male,
        female:         genderMap.Female,
        others:         genderMap.Other,
        approved:       Number(stats.approved) || 0,
        redo:           Number(stats.redo)     || 0
      },
      charts: {
        referral:  { referred_in: referredIn, direct_walkin: directWalkin, referred_out: referredOut },
        categories: categoryRows.map(r => ({ name: r.name || 'General', value: Number(r.value) })),
        monthly:    monthlyRows.map(r => ({ month: r.month, patients: Number(r.patients) }))
      }
    };
    setCached(cacheKey, payload, 15000);

    res.json({ success: true, data: payload });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/casesheets?page=1&limit=20&status=&from_date=&to_date=&search=
const getDoctorCasesheets = async (req, res) => {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    const { page, limit, offset } = parsed;

    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { status, from_date, to_date, search } = req.query || {};
    const conditions = ['cs.doctor_id = ?'];
    const params = [doctorId];

    if (status && status !== 'all') {
      conditions.push('cs.status = ?');
      params.push(status);
    }
    if (from_date) {
      conditions.push('cs.consultation_date >= ?');
      params.push(from_date);
    }
    if (to_date) {
      conditions.push('cs.consultation_date <= ?');
      params.push(to_date);
    }
    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(p.patient_id LIKE ? OR p.first_name LIKE ? OR p.last_name LIKE ? OR cs.chief_complaint LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [[[doc]], [[{ total }]], [rows]] = await Promise.all([
      db.query('SELECT name FROM doctors WHERE id = ?', [doctorId]),
      db.query(
        `SELECT COUNT(*) AS total
         FROM case_sheets cs
         JOIN patients p ON cs.patient_id = p.id
         ${whereClause}`,
        params
      ),
      db.query(
        `SELECT
           cs.id,
           p.patient_id         AS patientId,
           CONCAT(p.first_name, ' ', COALESCE(p.last_name, '')) AS patientName,
           cs.consultation_date AS dateOfVisit,
           cs.chief_complaint   AS chiefComplaint,
           p3.treatment_plan    AS treatmentPlan,
           cs.status,
           cs.redo_reason       AS redoReason
         FROM case_sheets cs
         JOIN patients p ON cs.patient_id = p.id
         LEFT JOIN case_sheet_page3 p3 ON p3.case_sheet_id = cs.id
         ${whereClause}
         ORDER BY cs.consultation_date DESC, cs.id DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      ),
    ]);

    const totalCount = Number(total) || 0;
    const data = rows.map((row, index) => ({
      ...row,
      sno: offset + index + 1,
      doctorName: doc ? doc.name : '',
    }));

    res.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/casesheets/redo-count
const getRedoCount = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const [[result]] = await db.query(
      "SELECT COUNT(*) AS count FROM case_sheets WHERE doctor_id = ? AND status = 'Redo'",
      [doctorId]
    );

    res.json({ success: true, count: Number(result.count) });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/appointments?page=1&limit=20&status=&from_date=&to_date=&search=
const getDoctorAppointments = async (req, res) => {
  try {
    const parsed = parsePagination(req.query);
    if (parsed.error) {
      return res.status(400).json({ success: false, message: parsed.error });
    }
    const { page, limit, offset } = parsed;

    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { status, from_date, to_date, search } = req.query || {};
    const conditions = ['a.doctor_id = ?'];
    const params = [doctorId];

    if (status && status !== 'all') {
      conditions.push('a.status = ?');
      params.push(status);
    }
    if (from_date) {
      conditions.push('a.appointment_date >= ?');
      params.push(from_date);
    }
    if (to_date) {
      conditions.push('a.appointment_date <= ?');
      params.push(to_date);
    }
    if (search && String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(p.patient_id LIKE ? OR p.first_name LIKE ? OR p.last_name LIKE ? OR p.phone LIKE ?)');
      params.push(term, term, term, term);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [[[{ total }]], [rows]] = await Promise.all([
      db.query(
        `SELECT COUNT(*) AS total
         FROM appointments a
         JOIN patients p ON a.patient_id = p.id
         ${whereClause}`,
        params
      ),
      db.query(
        `SELECT
           a.id   AS appointmentId,
           p.patient_id AS patientId,
           CONCAT(p.first_name, ' ', COALESCE(p.last_name, '')) AS patientName,
           p.phone,
           DATE_FORMAT(a.appointment_date, '%Y-%m-%d') AS appointmentDate,
           TIME_FORMAT(a.appointment_time, '%l:%i %p') AS appointmentTime,
           a.status
         FROM appointments a
         JOIN patients p ON a.patient_id = p.id
         ${whereClause}
         ORDER BY a.appointment_date DESC, a.appointment_time DESC, a.id DESC
         LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      ),
    ]);

    const totalCount = Number(total) || 0;
    res.json({
      success: true,
      data: rows,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/performance?from_date=&to_date=
const getDoctorPerformance = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { from_date, to_date } = req.query;

    let where = "WHERE doctor_id = ?";
    const params = [doctorId];

    if (!from_date && !to_date) {
      where += " AND consultation_date = CURDATE()";
    } else {
      if (from_date) {
        where += " AND consultation_date >= ?";
        params.push(from_date);
      }
      if (to_date) {
        where += " AND consultation_date <= ?";
        params.push(to_date);
      }
    }

    const [
      [[stats]],
      [visitRows],
    ] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*)                   AS total_cases,
          COUNT(DISTINCT patient_id) AS unique_patients,
          COALESCE(SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved,
          COALESCE(SUM(CASE WHEN status = 'Redo'     THEN 1 ELSE 0 END), 0) AS redo
        FROM case_sheets
        ${where}
      `, params),
      db.query(`
        SELECT patient_id, COUNT(*) AS visit_count
        FROM case_sheets
        ${where}
        GROUP BY patient_id
      `, params),
    ]);

    const newPatients = visitRows.filter(r => Number(r.visit_count) === 1).length;
    const oldPatients = visitRows.filter(r => Number(r.visit_count) > 1).length;

    res.json({
      success: true,
      data: {
        total_cases:     Number(stats.total_cases)     || 0,
        unique_patients: Number(stats.unique_patients) || 0,
        approved:        Number(stats.approved)        || 0,
        redo:            Number(stats.redo)            || 0,
        new_patients:    newPatients,
        old_patients:    oldPatients
      }
    });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/transfers
const getDoctorTransfers = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const [rows] = await db.query(`
      SELECT
        pt.id,
        p.patient_id AS patientId,
        CONCAT(p.first_name, ' ', p.last_name) AS patientName,
        d.name  AS fromDoctor,
        p.phone AS mobileNumber,
        pt.reason,
        pt.notes,
        pt.status,
        a.appointment_date AS appointmentDate,
        a.appointment_time AS appointmentTime
      FROM patient_transfers pt
      JOIN patients p     ON pt.patient_id     = p.id
      LEFT JOIN doctors d ON pt.from_doctor_id = d.id
      JOIN appointments a ON pt.appointment_id = a.id
      WHERE pt.to_doctor_id = ?
      ORDER BY pt.transferred_at DESC
    `, [doctorId]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/patients — today's scheduled patients
const getDoctorPatients = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const today = new Date().toLocaleDateString('en-CA'); // local date as YYYY-MM-DD

    const [rows] = await db.query(`
      SELECT
        a.id                                   AS appointmentId,
        p.id                                   AS patientDbId,
        p.patient_id                           AS patientId,
        p.first_name                           AS firstName,
        p.last_name                            AS lastName,
        p.phone,
        a.appointment_time                     AS timeSlot,
        a.status,
        COALESCE(
          cs.chief_complaint,
          (SELECT GROUP_CONCAT(ac.custom_text SEPARATOR ', ')
           FROM appointment_complaints ac WHERE ac.appointment_id = a.id)
        )                                      AS chiefComplaint,
        cs.id                                  AS caseSheetId
      FROM appointments a
      JOIN patients p          ON a.patient_id    = p.id
      LEFT JOIN case_sheets cs ON cs.appointment_id = a.id
      WHERE a.doctor_id = ?
        AND a.appointment_date = ?
      ORDER BY a.appointment_time ASC
    `, [doctorId, today]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/casesheets/:id — full casesheet (all pages) for view/edit
const getCasesheetById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await ensureCasesheetAccess(req, res, id))) return;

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
    ]);
    const path = require('path');
    const images = imageRows.map(img => ({
      id: img.id,
      image_type: img.image_type,
      file_name: img.file_name,
      url: `/uploads/${img.image_type}/${path.basename(img.file_path)}`,
    }));

    // Consent file — use stored name, or derive from path if name was nulled out
    const consent = (page1 && page1.consent_file_path)
      ? {
          fileName: page1.consent_file_name || path.basename(page1.consent_file_path),
          url: `/uploads/consent/${path.basename(page1.consent_file_path)}`,
        }
      : null;

    // Look up the booked next-visit appointment time slot if a next_visit_date was saved
    let nextVisitSlot = null;
    if (page3 && page3.next_visit_date) {
      const [[nextAppt]] = await db.query(
        `SELECT TIME_FORMAT(appointment_time, '%l:%i %p') AS slot
         FROM appointments
         WHERE patient_id = ? AND doctor_id = ? AND appointment_date = ?
         ORDER BY id DESC LIMIT 1`,
        [cs.patient_id, cs.doctor_id, page3.next_visit_date]
      );
      if (nextAppt) nextVisitSlot = nextAppt.slot;
    }

    res.json({
      success: true,
      data: { ...cs, page1: page1 || null, page2: page2 || null, page3: page3 || null, hospitalizations, surgeries, nextVisitSlot, images, consent }
    });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/patients/:patientId/case-history
const getPatientCaseHistory = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { exclude } = req.query;

    const conditions = ['cs.patient_id = ?'];
    const values = [patientId];

    if (exclude) {
      conditions.push('cs.id != ?');
      values.push(exclude);
    }

    const [rows] = await db.query(`
      SELECT
        cs.id                              AS caseSheetId,
        cs.consultation_date               AS dateOfVisit,
        d.name                             AS doctorName,
        cs.chief_complaint                 AS complaint,
        p3.treatment_plan                  AS treatment,
        pr.id                              AS prescriptionId
      FROM case_sheets cs
      JOIN doctors d                ON cs.doctor_id     = d.id
      LEFT JOIN case_sheet_page3 p3 ON p3.case_sheet_id = cs.id
      LEFT JOIN prescriptions pr    ON pr.case_sheet_id = cs.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY cs.consultation_date DESC, cs.id DESC
    `, values);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/slots?date=YYYY-MM-DD
const getDoctorSlots = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'date query param is required' });

    const [rows] = await db.query(
      'SELECT appointment_time FROM appointments WHERE doctor_id = ? AND appointment_date = ?',
      [doctorId, date]
    );

    // Return as "HH:MM:SS" strings so frontend can compare with slotToDbTime()
    const times = rows.map(r => {
      const t = String(r.appointment_time);
      // MySQL may return "H:MM:SS" — normalise to "HH:MM:SS"
      const parts = t.split(':');
      return `${parts[0].padStart(2, '0')}:${parts[1]}:${parts[2] || '00'}`;
    });

    res.json({ success: true, data: times });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/reports
const getDoctorReports = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const [
      [[{ totalPatients }]],
      [[{ totalAppointments }]],
      [genderCount],
      [appointmentStatus],
      [monthlyAppointments],
    ] = await Promise.all([
      db.query('SELECT COUNT(DISTINCT patient_id) AS totalPatients FROM case_sheets WHERE doctor_id = ?', [doctorId]),
      db.query('SELECT COUNT(*) AS totalAppointments FROM appointments WHERE doctor_id = ?', [doctorId]),
      db.query(`
        SELECT p.gender, COUNT(*) AS count
        FROM case_sheets cs
        JOIN patients p ON cs.patient_id = p.id
        WHERE cs.doctor_id = ?
        GROUP BY p.gender
      `, [doctorId]),
      db.query(`
        SELECT status, COUNT(*) AS count
        FROM appointments
        WHERE doctor_id = ?
        GROUP BY status
      `, [doctorId]),
      db.query(`
        SELECT MONTH(appointment_date) AS month, COUNT(*) AS count
        FROM appointments
        WHERE doctor_id = ?
        GROUP BY MONTH(appointment_date)
        ORDER BY month
      `, [doctorId]),
    ]);

    res.json({
      success: true,
      data: {
        totalPatients:      Number(totalPatients)      || 0,
        totalAppointments:  Number(totalAppointments)  || 0,
        genderCount,
        appointmentStatus,
        monthlyAppointments
      }
    });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/doctor/forwarded-patients — casesheets an Intermediate OP has
// forwarded to this doctor for review/action.
const getForwardedPatients = async (req, res) => {
  try {
    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.json({ success: true, data: [] });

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
    `, [doctorId]);

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PATCH /api/doctor/forwarded-patients/:id/status — Body: { status: 'Reviewed'|'Completed' }
// Lets this doctor track their own progress on a forward; does not touch the
// underlying casesheet in any way.
const updateForwardStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Reviewed', 'Completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be Reviewed or Completed' });
    }

    const doctorId = await getDoctorId(req.user.user_id);
    if (!doctorId) return res.status(404).json({ success: false, message: 'Doctor not found' });

    await db.query(
      'UPDATE patient_forwards SET status = ? WHERE id = ? AND to_doctor_id = ?',
      [status, id, doctorId]
    );

    res.json({ success: true, message: 'Forward status updated' });
  } catch (err) {
    console.error('doctorDashboardController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getDoctorHome,
  getDoctorCasesheets,
  getRedoCount,
  getDoctorAppointments,
  getDoctorPerformance,
  getDoctorTransfers,
  getDoctorPatients,
  getDoctorSlots,
  getCasesheetById,
  getPatientCaseHistory,
  getDoctorReports,
  getForwardedPatients,
  updateForwardStatus
};
