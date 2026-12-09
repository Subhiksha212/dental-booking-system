const db = require('../config/db');
const { getCached, setCached } = require('../utils/cache');

const KPI_CACHE_KEY = 'kpi:hod:summary';

// Consolidated from 13 sequential queries into 3 single-pass sargable aggregate queries run in parallel
const getKpiCards = async (_req, res) => {
  try {
    const cached = getCached(KPI_CACHE_KEY);
    if (cached) {
      return res.json({ success: true, data: cached });
    }

    const [
      [[patientStats]],
      [[caseSheetStats]],
      [[doctorStats]],
    ] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*) AS total_patients,
          COALESCE(SUM(CASE WHEN created_at >= DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01')
                             AND created_at < DATE_ADD(DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01'), INTERVAL 1 MONTH)
                            THEN 1 ELSE 0 END), 0) AS new_patients,
          COALESCE(SUM(CASE WHEN created_at < DATE_FORMAT(CURRENT_DATE(), '%Y-%m-01') THEN 1 ELSE 0 END), 0) AS old_patients,
          COALESCE(SUM(CASE WHEN gender = 'Male'   THEN 1 ELSE 0 END), 0) AS male_patients,
          COALESCE(SUM(CASE WHEN gender = 'Female' THEN 1 ELSE 0 END), 0) AS female_patients,
          COALESCE(SUM(CASE WHEN gender = 'Others' THEN 1 ELSE 0 END), 0) AS other_patients,
          COALESCE(SUM(CASE WHEN dob > DATE_SUB(CURDATE(), INTERVAL 18 YEAR) THEN 1 ELSE 0 END), 0) AS children
        FROM patients
      `),
      db.query(`
        SELECT
          COALESCE(SUM(CASE WHEN type_of_case = 'IP'   THEN 1 ELSE 0 END), 0) AS in_patients,
          COALESCE(SUM(CASE WHEN type_of_case = 'CGHS' THEN 1 ELSE 0 END), 0) AS cghs,
          COALESCE(SUM(CASE WHEN type_of_case = 'MLC'  THEN 1 ELSE 0 END), 0) AS mlc,
          COALESCE(SUM(CASE WHEN referred_in = TRUE    THEN 1 ELSE 0 END), 0) AS referred_in,
          COALESCE(SUM(CASE WHEN referred_out = TRUE   THEN 1 ELSE 0 END), 0) AS referred_out
        FROM case_sheets
      `),
      db.query(`SELECT COUNT(*) AS employees FROM doctors WHERE is_active = TRUE`),
    ]);

    const data = {
      total_patients: Number(patientStats?.total_patients) || 0,
      new_patients: Number(patientStats?.new_patients) || 0,
      old_patients: Number(patientStats?.old_patients) || 0,
      male_patients: Number(patientStats?.male_patients) || 0,
      female_patients: Number(patientStats?.female_patients) || 0,
      other_patients: Number(patientStats?.other_patients) || 0,
      children: Number(patientStats?.children) || 0,
      in_patients: Number(caseSheetStats?.in_patients) || 0,
      cghs: Number(caseSheetStats?.cghs) || 0,
      mlc: Number(caseSheetStats?.mlc) || 0,
      referred_in: Number(caseSheetStats?.referred_in) || 0,
      referred_out: Number(caseSheetStats?.referred_out) || 0,
      employees: Number(doctorStats?.employees) || 0,
    };

    setCached(KPI_CACHE_KEY, data, 15000);
    res.json({ success: true, data });
  } catch (err) {
    console.error('kpiController error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getKpiCards };
