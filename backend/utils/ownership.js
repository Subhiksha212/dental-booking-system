const db = require('../config/db');

/**
 * Verifies that the authenticated clinician is allowed to access/modify a casesheet.
 * - 'hod' and 'intermediate_op' have hospital-wide review scope.
 * - 'doctor' and 'junior_resident' must own the casesheet (or have it forwarded to them).
 */
const ensureCasesheetAccess = async (req, res, caseSheetId) => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return false;
  }
  if (['hod', 'intermediate_op'].includes(req.user.role)) {
    return true;
  }
  if (!['doctor', 'junior_resident'].includes(req.user.role)) {
    res.status(403).json({ success: false, message: 'Access denied' });
    return false;
  }

  const [[doctor]] = await db.query(
    'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
    [req.user.user_id]
  );
  if (!doctor) {
    res.status(403).json({ success: false, message: 'Access denied' });
    return false;
  }

  const [[cs]] = await db.query(
    `SELECT cs.doctor_id,
            (SELECT COUNT(*) FROM patient_forwards pf
             WHERE pf.case_sheet_id = cs.id AND pf.to_doctor_id = ?) AS forwarded
     FROM case_sheets cs WHERE cs.id = ?`,
    [doctor.id, caseSheetId]
  );
  if (!cs) {
    res.status(404).json({ success: false, message: 'Casesheet not found' });
    return false;
  }
  if (Number(cs.doctor_id) === Number(doctor.id) || Number(cs.forwarded) > 0) {
    return true;
  }

  res.status(403).json({ success: false, message: 'Access denied' });
  return false;
};

module.exports = { ensureCasesheetAccess };
