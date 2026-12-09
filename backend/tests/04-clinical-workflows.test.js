const request = require('supertest');
const { db, resetAndSeedTestDb, closePool } = require('./helpers/testDb');
const app = require('../server');

let seed;

beforeAll(async () => {
  seed = await resetAndSeedTestDb();
});

afterAll(async () => {
  await closePool();
});

describe('04 — Clinical Workflows, File Security & Consulting', () => {
  test('full Junior -> Intermediate -> Doctor -> HOD workflow with Redo preservation and prescription sync', async () => {
    const { hod, doc1, junior, inter, pat1 } = seed.users;

    // Seed unassigned appointment for Junior to claim
    const [apptRes] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status) VALUES (?, NULL, '2099-06-01', '10:00:00', 'Scheduled')",
      [pat1.patientDbId]
    );
    const appointmentId = apptRes.insertId;

    // 1. Junior sees unassigned patient and creates casesheet + starts treatment timer
    const qRes = await request(app).get('/api/junior/patients').set('Authorization', `Bearer ${junior.token}`);
    expect(qRes.status).toBe(200);
    expect(qRes.body.data.some((p) => p.appointmentId === appointmentId)).toBe(true);

    const startTx = await request(app)
      .post('/api/treatment/start')
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ appointment_id: appointmentId, patient_id: pat1.patientDbId, patient_name: 'Patient One' });
    expect(startTx.status).toBe(200);

    const csCreate = await request(app)
      .post('/api/casesheets')
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ patient_id: pat1.patientDbId, appointment_id: appointmentId, chief_complaint: 'Molar ache' });
    expect(csCreate.status).toBe(200);
    const caseSheetId = csCreate.body.caseSheetId;

    // Save Page 1, 2, 3
    expect((await request(app)
      .put(`/api/casesheets/${caseSheetId}/page1`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ chief_complaint: 'Molar ache', personal_history: ['None'], hospitalizations: [] })).status).toBe(200);

    expect((await request(app)
      .put(`/api/casesheets/${caseSheetId}/page2`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ dental_history: 'Caries', tooth_findings: { '16': 'Caries' } })).status).toBe(200);

    expect((await request(app)
      .put(`/api/casesheets/${caseSheetId}/page3`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ final_diagnosis: 'Pulpitis', treatment_plan: 'RCT' })).status).toBe(200);

    // 2. Intermediate sends back (Redo) -> saves redo_reason
    const sendBack = await request(app)
      .patch(`/api/intermediate/casesheets/${caseSheetId}/sendback`)
      .set('Authorization', `Bearer ${inter.token}`)
      .send({ reason: 'Add X-ray details' });
    expect(sendBack.status).toBe(200);

    // Junior updates Page 3 while Redo -> redo_reason must stay preserved until prescription is also saved
    await request(app)
      .put(`/api/casesheets/${caseSheetId}/page3`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ final_diagnosis: 'Irreversible Pulpitis', treatment_plan: 'RCT + Crown' });

    const [[heldRow]] = await db.query('SELECT status, redo_reason FROM case_sheets WHERE id = ?', [caseSheetId]);
    expect(heldRow.status).toBe('Redo');
    expect(heldRow.redo_reason).toBe('Add X-ray details');

    // Saving prescription moves Redo back to Waiting
    const rxRes = await request(app)
      .put(`/api/prescriptions/${caseSheetId}`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({
        advice: 'Warm saline gargle',
        next_visit_date: '2099-06-15',
        medicines: [{ type: 'Tab', name: 'Amoxicillin', dosage: { M: true, N: true }, food: 'AF', duration: '5' }],
      });
    expect(rxRes.status).toBe(200);

    const [[waitingRow]] = await db.query('SELECT status FROM case_sheets WHERE id = ?', [caseSheetId]);
    expect(waitingRow.status).toBe('Waiting');

    // 3. Intermediate forwards casesheet to Doctor 1 -> Doctor 1 cannot be bypassed by Doctor 2 on casesheet access
    const fwdRes = await request(app)
      .post(`/api/intermediate/casesheets/${caseSheetId}/forward`)
      .set('Authorization', `Bearer ${inter.token}`)
      .send({ to_doctor_id: doc1.doctorId, reason: 'Senior review' });
    expect(fwdRes.status).toBe(200);

    const completeTx = await request(app)
      .put(`/api/treatment/complete/${appointmentId}`)
      .set('Authorization', `Bearer ${junior.token}`);
    expect(completeTx.status).toBe(200);

    // Doctor 2 cannot view or mutate Junior's casesheet without forward/ownership
    const doc2Blocked = await request(app)
      .get(`/api/doctor/casesheets/${caseSheetId}`)
      .set('Authorization', `Bearer ${seed.users.doc2.token}`);
    expect(doc2Blocked.status).toBe(403);

    // HOD can review & approve
    const hodApprove = await request(app)
      .patch(`/api/hod/casesheets/${caseSheetId}/status`)
      .set('Authorization', `Bearer ${hod.token}`)
      .send({ status: 'Approved' });
    expect(hodApprove.status).toBe(200);

    // 4. Consulting request & reply flow
    const ask = await request(app)
      .post('/api/consulting/send')
      .set('Authorization', `Bearer ${inter.token}`)
      .send({ target_role: 'doctor', case_sheet_id: caseSheetId, question: 'Confirm dosage?' });
    expect(ask.status).toBe(200);

    const inbox = await request(app).get('/api/consulting/inbox').set('Authorization', `Bearer ${doc1.token}`);
    expect(inbox.status).toBe(200);
    expect(inbox.body.data.length).toBeGreaterThanOrEqual(1);

    const reply = await request(app)
      .put(`/api/consulting/reply/${ask.body.id}`)
      .set('Authorization', `Bearer ${doc1.token}`)
      .send({ reply: '500mg TID approved' });
    expect(reply.status).toBe(200);

    // 5. Upload protection: unauthenticated /uploads blocked, SVG upload rejected, health endpoint ok
    expect((await request(app).get('/uploads/xrays/test.png')).status).toBe(401);

    const svgReject = await request(app)
      .post('/api/xrays/upload')
      .set('Authorization', `Bearer ${seed.users.xray.token}`)
      .attach('xray', Buffer.from('<svg><script>alert(1)</script></svg>'), { filename: 'bad.svg', contentType: 'image/svg+xml' });
    expect(svgReject.status).toBe(400);

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.db).toBe('connected');

    // Junior completeCasesheet upsert test when case_sheet_page3 does not exist yet
    const [aJr] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status) VALUES (?, ?, '2099-08-01', '11:00:00', 'Scheduled')",
      [pat1.patientDbId, junior.doctorId]
    );
    const [csJr] = await db.query(
      "INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint, status) VALUES (?, ?, ?, '2099-08-01', 'Checkup', 'Approved')",
      [pat1.patientDbId, junior.doctorId, aJr.insertId]
    );
    const badComplete = await request(app)
      .patch(`/api/junior/casesheets/${csJr.insertId}/complete`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ next_visit_date: '1999-01-01' });
    expect(badComplete.status).toBe(400);

    const okComplete = await request(app)
      .patch(`/api/junior/casesheets/${csJr.insertId}/complete`)
      .set('Authorization', `Bearer ${junior.token}`)
      .send({ next_visit_date: '2099-08-15' });
    expect(okComplete.status).toBe(200);
    const [[p3Upsert]] = await db.query('SELECT DATE_FORMAT(next_visit_date, "%Y-%m-%d") AS nvd FROM case_sheet_page3 WHERE case_sheet_id = ?', [csJr.insertId]);
    expect(p3Upsert.nvd).toBe('2099-08-15');

    // X-ray URL portability with PUBLIC_BASE_URL
    const { getPublicUrl } = require('../utils/uploadService');
    process.env.PUBLIC_BASE_URL = 'https://clinic.example.com/';
    expect(getPublicUrl('scan1.png')).toBe('https://clinic.example.com/uploads/xrays/scan1.png');
    delete process.env.PUBLIC_BASE_URL;
    expect(getPublicUrl('scan1.png')).toBe('/uploads/xrays/scan1.png');
  });
});
