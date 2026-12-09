const request = require('supertest');
const { db, resetAndSeedTestDb, closePool } = require('./helpers/testDb');
const { clearAnalyticsCache } = require('../utils/cache');
const app = require('../server');

let seed;

beforeAll(async () => {
  seed = await resetAndSeedTestDb();
});

afterAll(async () => {
  await closePool();
});

describe('03 — Doctors CRUD, Optimized KPI/Charts Analytics & Doctor Pagination', () => {
  test('HOD doctor CRUD works with optional fields omitted, rolls back duplicates & exposes no passwords', async () => {
    const { hod, departmentId } = seed.users;

    // Minimal required fields only (optional fields omitted -> no undefined bind crash, no password returned)
    const minimalRes = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${hod.token}`)
      .send({
        emp_id: 'EMP-MIN-01',
        name: 'Dr. Minimal',
        email: 'minimaldoc@test.local',
        phone_primary: '9111122200',
      });
    expect(minimalRes.status).toBe(201);
    expect(minimalRes.body.setupRequired).toBe(true);
    expect(minimalRes.body.temporaryPassword).toBeUndefined();
    expect(minimalRes.body.password).toBeUndefined();

    // Invalid department_id rejected cleanly with 400
    const badDept = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${hod.token}`)
      .send({
        emp_id: 'EMP-BAD-DEPT',
        name: 'Dr. BadDept',
        email: 'baddept@test.local',
        phone_primary: '9111122201',
        department_id: 999999,
      });
    expect(badDept.status).toBe(400);

    const addRes = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${hod.token}`)
      .send({
        emp_id: 'EMP-NEW-99',
        name: 'Dr. Added',
        email: 'addeddoc@test.local',
        phone_primary: '9111122223',
        designation: 'Lecturer',
        department_id: departmentId,
        specialization: 'Endodontics',
        role_title: 'Doctor',
        role: 'doctor',
      });
    expect(addRes.status).toBe(201);
    expect(addRes.body.temporaryPassword).toBeUndefined();

    // Duplicate emp_id rolls back cleanly without orphan user row
    const dupRes = await request(app)
      .post('/api/doctors')
      .set('Authorization', `Bearer ${hod.token}`)
      .send({
        emp_id: 'EMP-NEW-99',
        name: 'Dr. Dup',
        email: 'neverinserted@test.local',
        phone_primary: '9111122224',
        department_id: departmentId,
      });
    expect(dupRes.status).toBe(400);
    const [[orphanUser]] = await db.query("SELECT id FROM users WHERE email = 'neverinserted@test.local'");
    expect(orphanUser).toBeUndefined();

    const listRes = await request(app).get('/api/doctors').set('Authorization', `Bearer ${hod.token}`);
    expect(listRes.status).toBe(200);
    const added = listRes.body.data.find((d) => d.emp_id === 'EMP-NEW-99');
    expect(added).toBeDefined();

    const delRes = await request(app).delete(`/api/doctors/${added.id}`).set('Authorization', `Bearer ${hod.token}`);
    expect(delRes.status).toBe(200);
  });

  test('KPI, Charts, and Analysis calculations match exact database state (with parallel queries & cache invalidation)', async () => {
    const { hod, doc1, pat1, pat2 } = seed.users;

    // Seed known case sheets with specific types and referral flags
    const [a1] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status) VALUES (?, ?, '2026-12-10', '09:00:00', 'Completed')",
      [pat1.patientDbId, doc1.doctorId]
    );
    const [a2] = await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status) VALUES (?, ?, '2026-12-11', '09:30:00', 'Completed')",
      [pat2.patientDbId, doc1.doctorId]
    );
    await db.query(
      `INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint, type_of_case, referred_in, referred_out, status)
       VALUES (?, ?, ?, '2026-12-10', 'Pain', 'MLC', 1, 0, 'Approved')`,
      [pat1.patientDbId, doc1.doctorId, a1.insertId]
    );
    await db.query(
      `INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint, type_of_case, referred_in, referred_out, status)
       VALUES (?, ?, ?, '2026-12-11', 'Checkup', 'IP', 0, 1, 'Redo')`,
      [pat2.patientDbId, doc1.doctorId, a2.insertId]
    );

    const kpiRes = await request(app).get('/api/kpi').set('Authorization', `Bearer ${hod.token}`);
    expect(kpiRes.status).toBe(200);
    expect(kpiRes.body.data).toMatchObject({
      total_patients: 2,
      male_patients: 1,
      female_patients: 1,
      other_patients: 0,
      children: 1,
      in_patients: 1,
      cghs: 0,
      mlc: 1,
      referred_in: 1,
      referred_out: 1,
      employees: 6,
    });

    // Seed case_sheet_page3 treatment_plan records and verify real treatment-type chart aggregation
    const [csRows] = await db.query('SELECT id FROM case_sheets ORDER BY id ASC');
    await db.query("INSERT INTO case_sheet_page3 (case_sheet_id, treatment_plan) VALUES (?, 'Root Canal Therapy'), (?, 'Scaling & Polishing')", [csRows[0].id, csRows[1].id]);
    const ttRes = await request(app).get('/api/charts/treatment-type').set('Authorization', `Bearer ${hod.token}`);
    expect(ttRes.status).toBe(200);
    expect(ttRes.body.data).toEqual(
      expect.arrayContaining([
        { name: 'Root Canal Therapy', value: 1 },
        { name: 'Scaling & Polishing', value: 1 },
      ])
    );

    // Verify caching works cleanly when ENABLE_ANALYTICS_CACHE=true
    process.env.ENABLE_ANALYTICS_CACHE = 'true';
    const kpiCached1 = await request(app).get('/api/kpi').set('Authorization', `Bearer ${hod.token}`);
    const kpiCached2 = await request(app).get('/api/kpi').set('Authorization', `Bearer ${hod.token}`);
    expect(kpiCached1.body.data).toEqual(kpiCached2.body.data);
    delete process.env.ENABLE_ANALYTICS_CACHE;
    clearAnalyticsCache();

    const refRes = await request(app).get('/api/charts/referral-status').set('Authorization', `Bearer ${hod.token}`);
    expect(refRes.status).toBe(200);
    const directWalkin = refRes.body.data.find((x) => x.name === 'Direct Walk-in')?.value;
    expect(directWalkin).toBe(0);

    const statsRes = await request(app).get('/api/analysis/stats').set('Authorization', `Bearer ${hod.token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data).toEqual({
      total_cases: 2,
      total_patients: 2,
      approved: 1,
      redo: 1,
    });

    const reportsRes = await request(app).get('/api/hod/reports').set('Authorization', `Bearer ${hod.token}`);
    expect(reportsRes.status).toBe(200);
    expect(reportsRes.body.data.totalPatients).toBe(2);
  });

  test('paginates /api/doctor/appointments and /api/doctor/casesheets with filtering, bounds & isolation', async () => {
    const { doc1, doc2, pat1, pat2 } = seed.users;

    // Seed 26 appointments & casesheets for doc1 + 3 isolated for doc2
    for (let i = 0; i < 26; i++) {
      const hour = String(9 + Math.floor(i / 4)).padStart(2, '0');
      const min = String((i % 4) * 15).padStart(2, '0');
      const day = String(1 + (i % 20)).padStart(2, '0');
      const [ar] = await db.query(
        `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status)
         VALUES (?, ?, ?, ?, ?)`,
        [i % 2 === 0 ? pat1.patientDbId : pat2.patientDbId, doc1.doctorId, `2027-01-${day}`, `${hour}:${min}:00`, i < 5 ? 'Cancelled' : 'Scheduled']
      );
      await db.query(
        `INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint, type_of_case, status)
         VALUES (?, ?, ?, ?, ?, 'General', ?)`,
        [pat1.patientDbId, doc1.doctorId, ar.insertId, `2027-01-${day}`, `Complaint-${i}`, i < 3 ? 'Approved' : 'Waiting']
      );
    }

    const [doc2Appt] = await db.query(
      `INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status)
       VALUES (?, ?, '2027-02-01', '11:00:00', 'Scheduled')`,
      [pat2.patientDbId, doc2.doctorId]
    );
    await db.query(
      `INSERT INTO case_sheets (patient_id, doctor_id, appointment_id, consultation_date, chief_complaint, status)
       VALUES (?, ?, ?, '2027-02-01', 'Doc2OnlySecret', 'Waiting')`,
      [pat2.patientDbId, doc2.doctorId, doc2Appt.insertId]
    );

    // Page 1 default limit=20 (total for doc1 = 2 + 26 = 28)
    const p1Appts = await request(app)
      .get('/api/doctor/appointments?page=1&limit=20')
      .set('Authorization', `Bearer ${doc1.token}`);
    expect(p1Appts.status).toBe(200);
    expect(p1Appts.body.data).toHaveLength(20);
    expect(p1Appts.body.pagination).toEqual({ page: 1, limit: 20, total: 28, totalPages: 2 });

    // Page 2 remainder
    const p2Appts = await request(app)
      .get('/api/doctor/appointments?page=2&limit=20')
      .set('Authorization', `Bearer ${doc1.token}`);
    expect(p2Appts.status).toBe(200);
    expect(p2Appts.body.data).toHaveLength(8);

    // Filter by status=Cancelled
    const filteredAppts = await request(app)
      .get('/api/doctor/appointments?status=Cancelled')
      .set('Authorization', `Bearer ${doc1.token}`);
    expect(filteredAppts.status).toBe(200);
    expect(filteredAppts.body.pagination.total).toBe(5);

    // Invalid page/limit values return 400
    expect((await request(app).get('/api/doctor/appointments?page=0').set('Authorization', `Bearer ${doc1.token}`)).status).toBe(400);
    expect((await request(app).get('/api/doctor/appointments?page=abc').set('Authorization', `Bearer ${doc1.token}`)).status).toBe(400);
    expect((await request(app).get('/api/doctor/casesheets?limit=-5').set('Authorization', `Bearer ${doc1.token}`)).status).toBe(400);

    // Max limit clamped at 100
    const maxLimitRes = await request(app)
      .get('/api/doctor/casesheets?limit=500')
      .set('Authorization', `Bearer ${doc1.token}`);
    expect(maxLimitRes.status).toBe(200);
    expect(maxLimitRes.body.pagination.limit).toBe(100);
    expect(maxLimitRes.body.pagination.total).toBe(28);
    expect(maxLimitRes.body.data.some((c) => c.chiefComplaint === 'Doc2OnlySecret')).toBe(false);

    // Empty search results
    const emptyRes = await request(app)
      .get('/api/doctor/casesheets?search=NonExistentQuery999')
      .set('Authorization', `Bearer ${doc1.token}`);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.data).toHaveLength(0);
    expect(emptyRes.body.pagination.totalPages).toBe(0);

    // Doctor 2 cannot see Doctor 1 records
    const doc2Res = await request(app)
      .get('/api/doctor/casesheets')
      .set('Authorization', `Bearer ${doc2.token}`);
    expect(doc2Res.status).toBe(200);
    expect(doc2Res.body.pagination.total).toBe(1);
    expect(doc2Res.body.data[0].chiefComplaint).toBe('Doc2OnlySecret');
  });
});
