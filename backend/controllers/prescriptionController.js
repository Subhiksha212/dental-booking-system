const db = require('../config/db');
const { ensureCasesheetAccess } = require('../utils/ownership');

const foodToDb = (f) => {
  if (f === 'BF')   return 'Before';
  if (f === 'AF')   return 'After';
  if (f === 'With') return 'With';
  return null;
};

const foodFromDb = (f) => {
  if (f === 'Before') return 'BF';
  if (f === 'After')  return 'AF';
  if (f === 'With')   return 'With';
  return '';
};

// GET /api/prescriptions/:casesheetId
const getPrescription = async (req, res) => {
  try {
    const { casesheetId } = req.params;
    if (!(await ensureCasesheetAccess(req, res, casesheetId))) return;
    const [[pr]] = await db.query(
      'SELECT * FROM prescriptions WHERE case_sheet_id = ?',
      [casesheetId]
    );
    if (!pr) return res.status(404).json({ success: false, message: 'No prescription found' });

    const [meds] = await db.query(
      'SELECT * FROM prescription_medicines WHERE prescription_id = ? ORDER BY id',
      [pr.id]
    );

    const medicines = meds.map((m) => ({
      type: m.type || '',
      name: m.name || '',
      dosage: { M: !!m.dosage_m, AN: !!m.dosage_an, E: !!m.dosage_e, N: !!m.dosage_n },
      quantityPerIntake: m.quantity_per_intake || '',
      food: foodFromDb(m.food),
      duration: m.duration_days !== null && m.duration_days !== undefined ? String(m.duration_days) : '',
      notes: m.notes || '',
    }));

    res.json({
      success: true,
      data: {
        id: pr.id,
        case_sheet_id: pr.case_sheet_id,
        advice: pr.advice || '',
        next_visit_date: pr.next_visit_date
          ? (pr.next_visit_date instanceof Date
              ? pr.next_visit_date.toISOString().slice(0, 10)
              : String(pr.next_visit_date).slice(0, 10))
          : '',
        medicines,
      },
    });
  } catch (err) {
    console.error('prescriptionController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/prescriptions/:casesheetId  (upsert)
const upsertPrescription = async (req, res) => {
  try {
    const { casesheetId } = req.params;
    if (!(await ensureCasesheetAccess(req, res, casesheetId))) return;
    const { advice, next_visit_date, medicines = [] } = req.body;

    const [[cs]] = await db.query('SELECT patient_id FROM case_sheets WHERE id = ?', [casesheetId]);
    if (!cs) return res.status(404).json({ success: false, message: 'Casesheet not found' });

    const [[existing]] = await db.query(
      'SELECT id FROM prescriptions WHERE case_sheet_id = ?',
      [casesheetId]
    );

    let prescriptionId;
    if (existing) {
      await db.query(
        'UPDATE prescriptions SET advice = ?, next_visit_date = ?, updated_at = NOW() WHERE id = ?',
        [advice || null, next_visit_date || null, existing.id]
      );
      prescriptionId = existing.id;
    } else {
      const [result] = await db.query(
        'INSERT INTO prescriptions (case_sheet_id, patient_id, advice, next_visit_date) VALUES (?, ?, ?, ?)',
        [casesheetId, cs.patient_id, advice || null, next_visit_date || null]
      );
      prescriptionId = result.insertId;
    }

    // Mark appointment as Completed now that prescription is saved
    await db.query(
      "UPDATE appointments SET status = 'Completed' WHERE id = (SELECT appointment_id FROM case_sheets WHERE id = ?)",
      [casesheetId]
    );

    // If this casesheet was in Redo state, both casesheet and prescription are now done — submit to HOD
    const [[csStatus]] = await db.query('SELECT status FROM case_sheets WHERE id = ?', [casesheetId]);
    if (csStatus?.status === 'Redo') {
      await db.query('UPDATE case_sheets SET status = ? WHERE id = ?', ['Waiting', casesheetId]);
    }

    await db.query('DELETE FROM prescription_medicines WHERE prescription_id = ?', [prescriptionId]);

    for (const m of medicines) {
      const dur = m.duration ? parseInt(m.duration, 10) : null;
      await db.query(
        `INSERT INTO prescription_medicines
          (prescription_id, type, name, dosage_m, dosage_an, dosage_e, dosage_n,
           quantity_per_intake, food, duration_days, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prescriptionId,
          m.type   || null,
          m.name   || '',
          m.dosage?.M  ? 1 : 0,
          m.dosage?.AN ? 1 : 0,
          m.dosage?.E  ? 1 : 0,
          m.dosage?.N  ? 1 : 0,
          m.quantityPerIntake || null,
          foodToDb(m.food),
          Number.isFinite(dur) ? dur : null,
          m.notes || null,
        ]
      );
    }

    res.json({ success: true, id: prescriptionId });
  } catch (err) {
    console.error('prescriptionController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { getPrescription, upsertPrescription };
