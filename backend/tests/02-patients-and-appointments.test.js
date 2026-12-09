const request = require('supertest');
const { db, createVerifiedSignupToken, resetAndSeedTestDb, closePool } = require('./helpers/testDb');
const app = require('../server');

let seed;

beforeAll(async () => {
  seed = await resetAndSeedTestDb();
});

afterAll(async () => {
  await closePool();
});

describe('02 — Patients CRUD, IDOR & Appointment Validation', () => {
  test('enforces signed OTP token on registration, issues SRMDH ID + JWT, and blocks reuse/duplicates', async () => {
    const noOtp = await request(app).post('/api/patients/register').send({
      first_name: 'NoOtp',
      email: 'nootp@test.local',
      phone: '9777700000',
      password: 'StrongPass@123',
    });
    expect(noOtp.status).toBe(403);

    const signupToken = await createVerifiedSignupToken('newpat@test.local');

    const weakPw = await request(app).post('/api/patients/register').send({
      first_name: 'Weak',
      email: 'weak@test.local',
      phone: '9777700001',
      password: '123',
      otpVerificationToken: signupToken,
    });
    expect(weakPw.status).toBe(400);

    const wrongEmailToken = await request(app).post('/api/patients/register').send({
      first_name: 'WrongEmail',
      email: 'other@test.local',
      phone: '9777700001',
      password: 'StrongPass@123',
      otpVerificationToken: signupToken,
    });
    expect(wrongEmailToken.status).toBe(403);

    const okReg = await request(app).post('/api/patients/register').send({
      first_name: 'New',
      last_name: 'Patient',
      email: 'newpat@test.local',
      phone: '9777700002',
      password: 'StrongPass@123',
      gender: 'Female',
      otpVerificationToken: signupToken,
    });
    expect(okReg.status).toBe(200);
    expect(okReg.body.success).toBe(true);
    expect(okReg.body.token).toBeTruthy();
    expect(okReg.body.patient_id).toMatch(/^SRMDH-\d{4}-\d{4}$/);

    // Same verified OTP token cannot be replayed
    const reuseRes = await request(app).post('/api/patients/register').send({
      first_name: 'Replay',
      email: 'newpat@test.local',
      phone: '9777700003',
      password: 'StrongPass@123',
      otpVerificationToken: signupToken,
    });
    expect(reuseRes.status).toBe(403);

    const dupToken = await createVerifiedSignupToken('newpat@test.local');
    const dupEmail = await request(app).post('/api/patients/register').send({
      first_name: 'Dup',
      email: 'newpat@test.local',
      phone: '9777700003',
      password: 'StrongPass@123',
      otpVerificationToken: dupToken,
    });
    expect(dupEmail.status).toBe(409);

    const dupPhoneToken = await createVerifiedSignupToken('newpat2@test.local');
    const dupPhone = await request(app).post('/api/patients/register').send({
      first_name: 'Dup2',
      email: 'newpat2@test.local',
      phone: '9777700002',
      password: 'StrongPass@123',
      otpVerificationToken: dupPhoneToken,
    });
    expect(dupPhone.status).toBe(409);
  });

  test('enforces cross-patient IDOR protection on PII, appointments, and profile updates', async () => {
    const { pat1, pat2 } = seed.users;

    const own = await request(app)
      .get(`/api/patients/${pat1.patientDbId}`)
      .set('Authorization', `Bearer ${pat1.token}`);
    expect(own.status).toBe(200);
    expect(own.body.email).toBe('pat1@test.local');

    const cross = await request(app)
      .get(`/api/patients/${pat2.patientDbId}`)
      .set('Authorization', `Bearer ${pat1.token}`);
    expect(cross.status).toBe(403);

    const crossHistory = await request(app)
      .get(`/api/patients/history/${pat2.patientDbId}`)
      .set('Authorization', `Bearer ${pat1.token}`);
    expect(crossHistory.status).toBe(403);

    const updateOwnName = await request(app)
      .patch(`/api/patients/${pat1.patientDbId}`)
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({ first_name: 'UpdatedOne' });
    expect(updateOwnName.status).toBe(200);

    // Changing contact email as patient requires server OTP
    const updateEmailNoOtp = await request(app)
      .patch(`/api/patients/${pat1.patientDbId}`)
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({ email: 'changed@test.local' });
    expect(updateEmailNoOtp.status).toBe(400);
  });

  test('enforces strict appointment_date and appointment_time validation & conflict detection', async () => {
    const { pat1, pat2, doc1 } = seed.users;

    // Invalid calendar date (Feb 30)
    const invalidCal = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({
        patient_db_id: pat1.patientDbId,
        doctor_id: doc1.doctorId,
        appointment_date: '2026-02-30',
        appointment_time: '9:00 AM – 9:15 AM',
      });
    expect(invalidCal.status).toBe(400);

    // Past date rejected
    const pastDate = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({
        patient_db_id: pat1.patientDbId,
        doctor_id: doc1.doctorId,
        appointment_date: '2020-01-01',
        appointment_time: '9:00 AM – 9:15 AM',
      });
    expect(pastDate.status).toBe(400);

    // Invalid appointment_time string rejected
    const badTime = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({
        patient_db_id: pat1.patientDbId,
        doctor_id: doc1.doctorId,
        appointment_date: '2099-05-10',
        appointment_time: '25:99 invalid',
      });
    expect(badTime.status).toBe(400);

    // Nonexistent doctor -> 404 (not 500 FK failure)
    const badDoc = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({
        patient_db_id: pat1.patientDbId,
        doctor_id: 999999,
        appointment_date: '2099-05-10',
        appointment_time: '9:00 AM – 9:15 AM',
      });
    expect(badDoc.status).toBe(404);

    // Valid future booking succeeds
    const okBook = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({
        patient_db_id: pat1.patientDbId,
        doctor_id: doc1.doctorId,
        appointment_date: '2099-05-10',
        appointment_time: '9:00 AM – 9:15 AM',
        complaints: ['Toothache'],
      });
    expect(okBook.status).toBe(200);
    expect(okBook.body.appointment_id).toBeDefined();

    // Doctor slot double-booking rejected -> 409
    const docConflict = await request(app)
      .post('/api/appointments/book-patient')
      .set('Authorization', `Bearer ${pat2.token}`)
      .send({
        patient_db_id: pat2.patientDbId,
        doctor_id: doc1.doctorId,
        appointment_date: '2099-05-10',
        appointment_time: '09:00:00',
      });
    expect(docConflict.status).toBe(409);

    // Slot lookup by-date validates bad date & returns booked time
    expect((await request(app).get('/api/appointments/by-date?date=invalid')).status).toBe(400);
    const byDate = await request(app).get('/api/appointments/by-date?date=2099-05-10');
    expect(byDate.status).toBe(200);
    expect(byDate.body.data.some((r) => String(r.appointment_time).startsWith('09:00'))).toBe(true);

    // Reschedule succeeds then Cancel succeeds; cannot reschedule Cancelled appointment
    const reschedOk = await request(app)
      .put(`/api/appointments/${okBook.body.appointment_id}/reschedule`)
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({ appointment_date: '2099-05-11', appointment_time: '10:00 AM – 10:15 AM' });
    expect(reschedOk.status).toBe(200);

    const cancelOk = await request(app)
      .put(`/api/appointments/cancel/${okBook.body.appointment_id}`)
      .set('Authorization', `Bearer ${pat1.token}`);
    expect(cancelOk.status).toBe(200);

    const reschedCancelled = await request(app)
      .put(`/api/appointments/${okBook.body.appointment_id}/reschedule`)
      .set('Authorization', `Bearer ${pat1.token}`)
      .send({ appointment_date: '2099-05-12', appointment_time: '10:00 AM – 10:15 AM' });
    expect(reschedCancelled.status).toBe(400);
  });

  test('prevents concurrent double-booking race conditions and excludes Cancelled/No Show slots', async () => {
    const { pat1, pat2, doc1 } = seed.users;

    // Seed a No Show appointment -> by-date must NOT block that slot and booking it succeeds
    await db.query(
      "INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, status) VALUES (?, ?, '2099-07-01', '14:30:00', 'No Show')",
      [pat1.patientDbId, doc1.doctorId]
    );
    const byDateNoShow = await request(app).get('/api/appointments/by-date?date=2099-07-01');
    expect(byDateNoShow.status).toBe(200);
    expect(byDateNoShow.body.data.some((r) => String(r.appointment_time).startsWith('14:30'))).toBe(false);

    // Concurrent booking of identical slot (2099-07-01 14:30) by two different patients -> 1 succeeds (200), 1 gets 409
    const [rA, rB] = await Promise.all([
      request(app)
        .post('/api/appointments/book-patient')
        .set('Authorization', `Bearer ${pat1.token}`)
        .send({ patient_db_id: pat1.patientDbId, doctor_id: doc1.doctorId, appointment_date: '2099-07-01', appointment_time: '14:30' }),
      request(app)
        .post('/api/appointments/book-patient')
        .set('Authorization', `Bearer ${pat2.token}`)
        .send({ patient_db_id: pat2.patientDbId, doctor_id: doc1.doctorId, appointment_date: '2099-07-01', appointment_time: '14:30:00' }),
    ]);

    const statuses = [rA.status, rB.status].sort();
    expect(statuses).toEqual([200, 409]);
  });
});
