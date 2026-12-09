const db = require('../config/db');
const { getCached, setCached } = require('../utils/cache');

// GET doctor list for dropdown
const getDoctorList = async (_req, res) => {
  try {
    const cacheKey = 'analysis:hod:doctors';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [doctors] = await db.query(
      'SELECT id, name, emp_id FROM doctors WHERE is_active = TRUE ORDER BY name'
    );
    setCached(cacheKey, doctors, 30000);
    res.json({ success: true, data: doctors });
  } catch (err) {
    console.error('analysisController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET doctor analysis stats (consolidated from 4 sequential queries into 1 aggregate query)
const getDoctorAnalysis = async (req, res) => {
  const { doctor_id, from_date, to_date } = req.query;

  try {
    const cacheKey = `analysis:hod:stats:${doctor_id || 'all'}:${from_date || ''}:${to_date || ''}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const conditions = [];
    const params = [];

    if (doctor_id && doctor_id !== 'all') {
      conditions.push('cs.doctor_id = ?');
      params.push(doctor_id);
    }

    if (from_date) {
      conditions.push('cs.consultation_date >= ?');
      params.push(from_date);
    }

    if (to_date) {
      conditions.push('cs.consultation_date <= ?');
      params.push(to_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[row]] = await db.query(
      `SELECT
         COUNT(*) AS total_cases,
         COUNT(DISTINCT cs.patient_id) AS total_patients,
         COALESCE(SUM(CASE WHEN cs.status = 'Approved' THEN 1 ELSE 0 END), 0) AS approved,
         COALESCE(SUM(CASE WHEN cs.status = 'Redo'     THEN 1 ELSE 0 END), 0) AS redo
       FROM case_sheets cs ${whereClause}`,
      params
    );

    const data = {
      total_cases: Number(row?.total_cases) || 0,
      total_patients: Number(row?.total_patients) || 0,
      approved: Number(row?.approved) || 0,
      redo: Number(row?.redo) || 0,
    };

    setCached(cacheKey, data, 15000);
    res.json({ success: true, data });
  } catch (err) {
    console.error('analysisController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET old vs new patients bar chart data (monthly)
const getOldVsNewChart = async (req, res) => {
  const { doctor_id, from_date, to_date } = req.query;

  try {
    const cacheKey = `analysis:hod:chart:${doctor_id || 'all'}:${from_date || ''}:${to_date || ''}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const conditions = ['a.doctor_id IS NOT NULL'];
    const params = [];

    if (doctor_id && doctor_id !== 'all') {
      conditions.push('a.doctor_id = ?');
      params.push(doctor_id);
    }

    if (from_date) {
      conditions.push('a.appointment_date >= ?');
      params.push(from_date);
    }

    if (to_date) {
      conditions.push('a.appointment_date <= ?');
      params.push(to_date);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const [rows] = await db.query(
      `SELECT
        DATE_FORMAT(a.appointment_date, '%b') AS month,
        MONTH(a.appointment_date) AS month_num,
        YEAR(a.appointment_date) AS year,
        SUM(CASE WHEN visit_count.total_visits = 1 THEN 1 ELSE 0 END) AS new_patients,
        SUM(CASE WHEN visit_count.total_visits > 1 THEN 1 ELSE 0 END) AS old_patients
       FROM appointments a
       JOIN (
         SELECT patient_id, COUNT(*) AS total_visits
         FROM appointments
         GROUP BY patient_id
       ) AS visit_count ON a.patient_id = visit_count.patient_id
       ${whereClause}
       GROUP BY year, month_num, month
       ORDER BY year, month_num`,
      params
    );

    setCached(cacheKey, rows, 15000);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('analysisController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getDoctorList, getDoctorAnalysis, getOldVsNewChart };
