const db = require('../config/db');
const { getCached, setCached } = require('../utils/cache');

// Patient Distribution — New vs Old (single-pass sargable aggregate)
const getPatientDistribution = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:patient-distribution';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [[row]] = await db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
                            AND created_at < DATE_ADD(DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
                           THEN 1 ELSE 0 END), 0) AS new_patients,
         COALESCE(SUM(CASE WHEN created_at < DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01') THEN 1 ELSE 0 END), 0) AS old_patients
       FROM patients`
    );

    const data = [
      { name: 'New Patients', value: Number(row?.new_patients) || 0 },
      { name: 'Old Patients', value: Number(row?.old_patients) || 0 },
    ];
    setCached(cacheKey, data, 15000);
    res.json({ success: true, data });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Gender Basis — Male, Female, Others
const getGenderBasis = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:gender';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [rows] = await db.query(
      `SELECT gender AS name, COUNT(*) AS value
       FROM patients
       GROUP BY gender`
    );
    setCached(cacheKey, rows, 15000);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Referral Status — Referred In, Direct Walk-in, Referred Out (consolidated single query)
const getReferralStatus = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:referral-status';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [[row]] = await db.query(
      `SELECT
         COALESCE(SUM(CASE WHEN referred_in = TRUE THEN 1 ELSE 0 END), 0) AS referred_in,
         COALESCE(SUM(CASE WHEN referred_out = TRUE THEN 1 ELSE 0 END), 0) AS referred_out,
         COALESCE(SUM(CASE WHEN COALESCE(referred_in, 0) = 0 AND COALESCE(referred_out, 0) = 0 THEN 1 ELSE 0 END), 0) AS direct_walkin_raw,
         COUNT(*) AS total
       FROM case_sheets`
    );

    const referred_in = Number(row?.referred_in) || 0;
    const referred_out = Number(row?.referred_out) || 0;
    const direct_walkin = row?.direct_walkin_raw != null
      ? Number(row.direct_walkin_raw)
      : Math.max(0, (Number(row?.total) || 0) - referred_in - referred_out);

    const data = [
      { name: 'Referred In', value: referred_in },
      { name: 'Direct Walk-in', value: direct_walkin },
      { name: 'Referred Out', value: referred_out },
    ];
    setCached(cacheKey, data, 15000);
    res.json({ success: true, data });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Patient Category — CGHS, IP, MLC, General etc
const getPatientCategory = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:patient-category';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [rows] = await db.query(
      `SELECT type_of_case AS title, COUNT(*) AS value
       FROM case_sheets
       GROUP BY type_of_case`
    );
    setCached(cacheKey, rows, 15000);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Monthly Patients — Bar graph data for current year (sargable date range)
const getMonthlyPatients = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:monthly-patients';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [rows] = await db.query(
      `SELECT DATE_FORMAT(appointment_date, '%b') AS month,
              MONTH(appointment_date) AS month_num,
              COUNT(*) AS patients
       FROM appointments
       WHERE appointment_date >= DATE_FORMAT(CURRENT_DATE(), '%Y-01-01')
         AND appointment_date < DATE_ADD(DATE_FORMAT(CURRENT_DATE(), '%Y-01-01'), INTERVAL 1 YEAR)
       GROUP BY month_num, month
       ORDER BY month_num`
    );
    setCached(cacheKey, rows, 15000);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Treatment Type — aggregates recorded treatment plans from case_sheet_page3
const getTreatmentType = async (_req, res) => {
  try {
    const cacheKey = 'charts:hod:treatment-type';
    const cached = getCached(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [rows] = await db.query(
      `SELECT TRIM(treatment_plan) AS name, COUNT(*) AS value
       FROM case_sheet_page3
       WHERE treatment_plan IS NOT NULL AND TRIM(treatment_plan) != ''
       GROUP BY TRIM(treatment_plan)
       ORDER BY value DESC, name ASC
       LIMIT 15`
    );

    const data = rows.map((r) => ({ name: r.name, value: Number(r.value) || 0 }));
    setCached(cacheKey, data, 15000);
    res.json({ success: true, data });
  } catch (err) {
    console.error('chartsController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getPatientDistribution,
  getGenderBasis,
  getReferralStatus,
  getPatientCategory,
  getMonthlyPatients,
  getTreatmentType,
};
