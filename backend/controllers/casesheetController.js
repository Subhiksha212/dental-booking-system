const db = require('../config/db');
const { ensureCasesheetAccess } = require('../utils/ownership');
const { invalidateCachePrefix } = require('../utils/cache');

// POST /api/casesheets — create a new casesheet record
const createCasesheet = async (req, res) => {
  try {
    const { patient_id, appointment_id, consultation_date, consultation_time, chief_complaint, type_of_case, referred_in, referred_out } = req.body;

    if (!patient_id || !appointment_id) {
      return res.status(400).json({ success: false, message: 'patient_id and appointment_id are required' });
    }

    // Get doctor_id from the JWT user
    const [[doctor]] = await db.query(
      'SELECT id FROM doctors WHERE user_id = ? AND is_active = TRUE',
      [req.user.user_id]
    );
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });

    const today = consultation_date || new Date().toLocaleDateString('en-CA'); // local date as YYYY-MM-DD
    const now   = consultation_time || new Date().toTimeString().slice(0, 8);

    // Atomic upsert — INSERT IGNORE skips silently if appointment_id already exists (UNIQUE constraint)
    await db.query(
      `INSERT IGNORE INTO case_sheets
        (patient_id, doctor_id, appointment_id, consultation_date, consultation_time, chief_complaint, type_of_case, referred_in, referred_out, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Waiting')`,
      [patient_id, doctor.id, appointment_id, today, now, chief_complaint || null, type_of_case || 'General', referred_in ? 1 : 0, referred_out ? 1 : 0]
    );

    const [[row]] = await db.query(
      'SELECT id FROM case_sheets WHERE appointment_id = ?',
      [appointment_id]
    );

    // Keep the appointment's doctor_id in sync with whoever owns the casesheet.
    // No-op for the existing Doctor/HOD flow (already their own appointment);
    // for a Junior claiming an unassigned first-time booking, this assigns it
    // to them and drops it out of every other junior's "New Patients" queue.
    await db.query('UPDATE appointments SET doctor_id = ? WHERE id = ?', [doctor.id, appointment_id]);
    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('charts:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix(`doctor_home:${doctor.id}`);

    res.json({ success: true, caseSheetId: row.id });
  } catch (err) {
    console.error('casesheetController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/casesheets/:id/page1
const savePage1 = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await ensureCasesheetAccess(req, res, id))) return;
    const {
      chief_complaint, type_of_case, referred_in, referred_out,
      referred_in_details, height, weight, bmi, spo2, pulse,
      blood_pressure, temperature, respiratory_rate, pain_score,
      has_allergy, allergy_details, present_complaints,
      personal_history, other_habit, nutritional_status,
      past_diseases, other_disease,
      has_previous_hospitalization, has_previous_surgery,
      menstrual_type, lmp_date, consent_file_name, video_consent_recorded,
      hospitalizations, surgeries
    } = req.body;

    // Update main case_sheets row
    await db.query(
      `UPDATE case_sheets SET chief_complaint=?, type_of_case=?, referred_in=?, referred_out=? WHERE id=?`,
      [chief_complaint || null, type_of_case || 'General', referred_in ? 1 : 0, referred_out ? 1 : 0, id]
    );

    // Upsert page1
    await db.query(
      `INSERT INTO case_sheet_page1
        (case_sheet_id, referred_in_details, height, weight, bmi, spo2, pulse, blood_pressure,
         temperature, respiratory_rate, pain_score, has_allergy, allergy_details, present_complaints,
         personal_history, other_habit, nutritional_status, past_diseases, other_disease,
         has_previous_hospitalization, has_previous_surgery, menstrual_type, lmp_date,
         consent_file_name, video_consent_recorded)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
         referred_in_details=VALUES(referred_in_details), height=VALUES(height), weight=VALUES(weight),
         bmi=VALUES(bmi), spo2=VALUES(spo2), pulse=VALUES(pulse), blood_pressure=VALUES(blood_pressure),
         temperature=VALUES(temperature), respiratory_rate=VALUES(respiratory_rate),
         pain_score=VALUES(pain_score), has_allergy=VALUES(has_allergy),
         allergy_details=VALUES(allergy_details), present_complaints=VALUES(present_complaints),
         personal_history=VALUES(personal_history), other_habit=VALUES(other_habit),
         nutritional_status=VALUES(nutritional_status), past_diseases=VALUES(past_diseases),
         other_disease=VALUES(other_disease),
         has_previous_hospitalization=VALUES(has_previous_hospitalization),
         has_previous_surgery=VALUES(has_previous_surgery), menstrual_type=VALUES(menstrual_type),
         lmp_date=VALUES(lmp_date),
         consent_file_name=COALESCE(VALUES(consent_file_name), consent_file_name),
         video_consent_recorded=VALUES(video_consent_recorded)`,
      [
        id, referred_in_details || null, height || null, weight || null, bmi || null,
        spo2 || null, pulse || null, blood_pressure || null, temperature || null,
        respiratory_rate || null, pain_score || null, has_allergy ? 1 : 0,
        allergy_details || null, present_complaints || null,
        personal_history ? JSON.stringify(personal_history) : null,
        other_habit || null, nutritional_status || null,
        past_diseases ? JSON.stringify(past_diseases) : null,
        other_disease || null, has_previous_hospitalization ? 1 : 0,
        has_previous_surgery ? 1 : 0, menstrual_type || null,
        lmp_date || null, consent_file_name || null, video_consent_recorded ? 1 : 0
      ]
    );

    // Replace hospitalizations
    await db.query('DELETE FROM case_sheet_hospitalizations WHERE case_sheet_id = ?', [id]);
    if (Array.isArray(hospitalizations) && hospitalizations.length > 0) {
      for (const h of hospitalizations) {
        await db.query(
          'INSERT INTO case_sheet_hospitalizations (case_sheet_id, hospital_name, purpose, treatment_done) VALUES (?,?,?,?)',
          [id, h.hospital_name, h.purpose || null, h.treatment_done || null]
        );
      }
    }

    // Replace surgeries
    await db.query('DELETE FROM case_sheet_surgeries WHERE case_sheet_id = ?', [id]);
    if (Array.isArray(surgeries) && surgeries.length > 0) {
      for (const s of surgeries) {
        await db.query(
          'INSERT INTO case_sheet_surgeries (case_sheet_id, surgery_name, age_during_surgery, year, complications) VALUES (?,?,?,?,?)',
          [id, s.surgery_name, s.age_during_surgery || null, s.year || null, s.complications || null]
        );
      }
    }

    res.json({ success: true, message: 'Page 1 saved' });
  } catch (err) {
    console.error('casesheetController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/casesheets/:id/page2
const savePage2 = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await ensureCasesheetAccess(req, res, id))) return;
    const {
      dental_history, habits_dental, soft_tissue, hard_tissue, tmj,
      tooth_findings, periodontal_status, occlusion,
      other_clinical_findings, xray_file_name, provisional_diagnosis
    } = req.body;

    await db.query(
      `INSERT INTO case_sheet_page2
        (case_sheet_id, dental_history, habits_dental, soft_tissue, hard_tissue, tmj,
         tooth_findings, periodontal_status, occlusion, other_clinical_findings,
         xray_file_name, provisional_diagnosis)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
         dental_history=VALUES(dental_history), habits_dental=VALUES(habits_dental),
         soft_tissue=VALUES(soft_tissue), hard_tissue=VALUES(hard_tissue), tmj=VALUES(tmj),
         tooth_findings=VALUES(tooth_findings), periodontal_status=VALUES(periodontal_status),
         occlusion=VALUES(occlusion), other_clinical_findings=VALUES(other_clinical_findings),
         xray_file_name=VALUES(xray_file_name), provisional_diagnosis=VALUES(provisional_diagnosis)`,
      [
        id, dental_history || null, habits_dental || null, soft_tissue || null,
        hard_tissue || null, tmj || null,
        tooth_findings ? JSON.stringify(tooth_findings) : null,
        periodontal_status || null, occlusion || null,
        other_clinical_findings || null, xray_file_name || null,
        provisional_diagnosis || null
      ]
    );

    res.json({ success: true, message: 'Page 2 saved' });
  } catch (err) {
    console.error('casesheetController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// PUT /api/casesheets/:id/page3
const savePage3 = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await ensureCasesheetAccess(req, res, id))) return;
    const {
      investigations, final_diagnosis, problem_list, treatment_plan,
      before_image_name, after_image_name, next_visit_date, referral_details
    } = req.body;

    await db.query(
      `INSERT INTO case_sheet_page3
        (case_sheet_id, investigations, final_diagnosis, problem_list, treatment_plan,
         before_image_name, after_image_name, next_visit_date, referral_details)
       VALUES (?,?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE
         investigations=VALUES(investigations), final_diagnosis=VALUES(final_diagnosis),
         problem_list=VALUES(problem_list), treatment_plan=VALUES(treatment_plan),
         before_image_name=VALUES(before_image_name), after_image_name=VALUES(after_image_name),
         next_visit_date=VALUES(next_visit_date), referral_details=VALUES(referral_details)`,
      [
        id, investigations || null, final_diagnosis || null,
        problem_list || null, treatment_plan || null,
        before_image_name || null, after_image_name || null,
        next_visit_date || null, referral_details || null
      ]
    );

    // Check current status — if this is a redo, keep status as Redo until prescription is also saved
    const [[current]] = await db.query('SELECT status FROM case_sheets WHERE id = ?', [id]);
    const isRedo = current?.status === 'Redo';

    let newStatus;
    if (req.user.role === 'hod') {
      newStatus = 'Approved';
    } else if (isRedo) {
      newStatus = 'Redo'; // hold — prescription must also be saved before submitting to HOD
    } else {
      newStatus = 'Waiting';
    }

    if (newStatus === 'Redo') {
      await db.query('UPDATE case_sheets SET status = ? WHERE id = ?', [newStatus, id]);
    } else {
      await db.query(
        'UPDATE case_sheets SET status = ?, redo_reason = NULL WHERE id = ?',
        [newStatus, id]
      );
    }

    // Mark appointment as Completed — doctor's consultation is done
    await db.query(
      "UPDATE appointments SET status = 'Completed' WHERE id = (SELECT appointment_id FROM case_sheets WHERE id = ?)",
      [id]
    );

    // Auto-create appointment for next visit date (same doctor)
    if (next_visit_date) {
      try {
        const [[cs]] = await db.query('SELECT patient_id, doctor_id FROM case_sheets WHERE id = ?', [id]);
        if (cs) {
          // Check no duplicate appointment already exists for same patient+doctor+date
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
      } catch (_) {}
    }

    invalidateCachePrefix('kpi:');
    invalidateCachePrefix('charts:');
    invalidateCachePrefix('analysis:');
    invalidateCachePrefix('doctor_home:');
    invalidateCachePrefix('hod:reports');

    res.json({ success: true, message: 'Page 3 saved and submitted for approval' });
  } catch (err) {
    console.error('casesheetController error:', err.message); res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = { createCasesheet, savePage1, savePage2, savePage3 };
