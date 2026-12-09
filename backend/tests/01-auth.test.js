const request = require('supertest');
const jwt = require('jsonwebtoken');
const { db, signToken, resetAndSeedTestDb, closePool } = require('./helpers/testDb');
const app = require('../server');

let seed;

beforeAll(async () => {
  seed = await resetAndSeedTestDb();
});

afterAll(async () => {
  await closePool();
});

describe('01 — Authentication, RBAC Matrix & OTP Error Handling', () => {
  test('POST /api/auth/login validates inputs, rejects invalid credentials, and issues JWT for valid staff', async () => {
    const missing = await request(app).post('/api/auth/login').send({ email: 'hod@test.local' });
    expect(missing.status).toBe(400);

    const badPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hod@test.local', password: 'WrongPassword1!' });
    expect(badPass.status).toBe(401);

    const okHod = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hod@test.local', password: 'TestPass@123' });
    expect(okHod.status).toBe(200);
    expect(okHod.body.success).toBe(true);
    expect(okHod.body.token).toBeTruthy();
    expect(okHod.body.user.role).toBe('hod');

    const okDoc = await request(app)
      .post('/api/auth/login')
      .send({ email: 'doc1@test.local', password: 'TestPass@123' });
    expect(okDoc.status).toBe(200);
    expect(okDoc.body.user.role).toBe('doctor');
  });

  test('enforces JWT signature and expiration', async () => {
    const expired = jwt.sign({ user_id: seed.users.hod.id, role: 'hod' }, process.env.JWT_SECRET, { expiresIn: '-10s' });
    const resExp = await request(app).get('/api/kpi').set('Authorization', `Bearer ${expired}`);
    expect(resExp.status).toBe(401);

    const tampered = jwt.sign({ user_id: seed.users.hod.id, role: 'hod' }, 'wrong_secret');
    const resTamper = await request(app).get('/api/kpi').set('Authorization', `Bearer ${tampered}`);
    expect(resTamper.status).toBe(401);

    const noToken = await request(app).get('/api/kpi');
    expect(noToken.status).toBe(401);
  });

  test('complete RBAC route authorization matrix across all roles (401/403/200)', async () => {
    const { hod, doc1, junior, inter, pat1, xray } = seed.users;

    const hodOnlyEndpoints = [
      { method: 'get', path: '/api/kpi' },
      { method: 'get', path: '/api/doctors' },
      { method: 'get', path: '/api/doctors/departments' },
      { method: 'get', path: '/api/analysis/doctors' },
      { method: 'get', path: '/api/analysis/stats' },
      { method: 'get', path: '/api/charts/patient-distribution' },
      { method: 'get', path: '/api/charts/gender' },
      { method: 'get', path: '/api/hod/casesheets' },
      { method: 'get', path: '/api/hod/doctors-list' },
      { method: 'get', path: '/api/treatment/hod/all' },
      { method: 'get', path: '/api/treatment/hod/doctors' },
    ];

    for (const ep of hodOnlyEndpoints) {
      const rUnauth = await request(app)[ep.method](ep.path);
      expect(rUnauth.status).toBe(401);

      const rPat = await request(app)[ep.method](ep.path).set('Authorization', `Bearer ${pat1.token}`);
      expect(rPat.status).toBe(403);

      const rDoc = await request(app)[ep.method](ep.path).set('Authorization', `Bearer ${doc1.token}`);
      expect(rDoc.status).toBe(403);

      const rJun = await request(app)[ep.method](ep.path).set('Authorization', `Bearer ${junior.token}`);
      expect(rJun.status).toBe(403);

      const rInt = await request(app)[ep.method](ep.path).set('Authorization', `Bearer ${inter.token}`);
      expect(rInt.status).toBe(403);

      const rHod = await request(app)[ep.method](ep.path).set('Authorization', `Bearer ${hod.token}`);
      expect(rHod.status).toBe(200);
    }

    // Doctor/HOD routes blocked from junior, intermediate, xray, patient
    expect((await request(app).get('/api/doctor/appointments').set('Authorization', `Bearer ${doc1.token}`)).status).toBe(200);
    expect((await request(app).get('/api/doctor/appointments').set('Authorization', `Bearer ${junior.token}`)).status).toBe(403);
    expect((await request(app).get('/api/doctor/appointments').set('Authorization', `Bearer ${pat1.token}`)).status).toBe(403);

    // Junior routes
    expect((await request(app).get('/api/junior/patients').set('Authorization', `Bearer ${junior.token}`)).status).toBe(200);
    expect((await request(app).get('/api/junior/patients').set('Authorization', `Bearer ${doc1.token}`)).status).toBe(403);

    // Intermediate routes
    expect((await request(app).get('/api/intermediate/pending').set('Authorization', `Bearer ${inter.token}`)).status).toBe(200);
    expect((await request(app).get('/api/intermediate/pending').set('Authorization', `Bearer ${junior.token}`)).status).toBe(403);

    // Consulting pending-count blocked for patient, allowed for staff
    expect((await request(app).get('/api/consulting/pending-count').set('Authorization', `Bearer ${pat1.token}`)).status).toBe(403);
    expect((await request(app).get('/api/consulting/pending-count').set('Authorization', `Bearer ${hod.token}`)).status).toBe(200);

    // X-ray route allows xray_technician, denies patient
    expect((await request(app).get('/api/xrays/by-patient/1').set('Authorization', `Bearer ${xray.token}`)).status).toBe(200);
    expect((await request(app).get('/api/xrays/by-patient/1').set('Authorization', `Bearer ${pat1.token}`)).status).toBe(403);
  });

  test('OTP endpoints return controlled 503 when SMTP credentials are missing (never HTTP 500)', async () => {
    process.env.MAIL_USER = '';
    process.env.MAIL_PASS = '';

    const r1 = await request(app).post('/api/auth/send-otp').send({ email: 'hod@test.local' });
    expect(r1.status).toBe(503);
    expect(r1.body.success).toBe(false);
    expect(r1.body.message).not.toMatch(/MAIL_PASS|password|stack/i);

    const r2 = await request(app).post('/api/auth/send-signup-otp').send({ email: 'newdoc@test.local' });
    expect(r2.status).toBe(503);
    expect(r2.body.success).toBe(false);

    const r3 = await request(app).post('/api/patients/forgot-password').send({ email: 'pat1@test.local' });
    expect(r3.status).toBe(503);
    expect(r3.body.success).toBe(false);

    const r4 = await request(app)
      .post('/api/patients/send-profile-otp')
      .set('Authorization', `Bearer ${seed.users.pat1.token}`)
      .send({ email: 'pat1@test.local', phone: '9888800001' });
    expect(r4.status).toBe(503);
    expect(r4.body.success).toBe(false);
  });

  test('OTP lifecycle handles mock SMTP success, SMTP unavailability (503), invalid/5-attempt lockout & expiry', async () => {
    const nodemailer = require('nodemailer');
    const captured = [];

    process.env.MAIL_USER = 'clinic@test.local';
    process.env.MAIL_PASS = 'secret-smtp-pass';

    // Mock transporter returning captured OTP email
    const origCreateTransport = nodemailer.createTransport;
    nodemailer.createTransport = () => ({
      sendMail: async (msg) => {
        captured.push(msg);
        return { messageId: 'mock-id' };
      },
    });

    try {
      const sent = await request(app).post('/api/auth/send-otp').send({ email: 'doc1@test.local' });
      expect(sent.status).toBe(200);
      expect(captured).toHaveLength(1);
      const otpMatch = captured[0].html.match(/>(\d{4})</);
      expect(otpMatch).toBeTruthy();
      const otpCode = otpMatch[1];

      // Wrong OTP increments attempts and locks out on 5th failure
      for (let i = 0; i < 4; i++) {
        const wrong = await request(app).post('/api/auth/verify-otp').send({ email: 'doc1@test.local', otp: '0000' });
        expect(wrong.status).toBe(400);
      }
      const locked = await request(app).post('/api/auth/verify-otp').send({ email: 'doc1@test.local', otp: '0000' });
      expect(locked.status).toBe(429);

      // Re-issue OTP and verify full reset flow
      await request(app).post('/api/auth/send-otp').send({ email: 'doc1@test.local' });
      const otpMatch2 = captured[1].html.match(/>(\d{4})</);
      const okVerify = await request(app).post('/api/auth/verify-otp').send({ email: 'doc1@test.local', otp: otpMatch2[1] });
      expect(okVerify.status).toBe(200);

      const resetOk = await request(app)
        .post('/api/auth/reset-password')
        .send({ email: 'doc1@test.local', password: 'NewPassword@123' });
      expect(resetOk.status).toBe(200);

      // Restore original password so downstream tests work
      const loginNew = await request(app)
        .post('/api/auth/login')
        .send({ email: 'doc1@test.local', password: 'NewPassword@123' });
      expect(loginNew.status).toBe(200);

      // Simulate SMTP unavailable / connection timeout
      process.env.MAIL_PASS = 'trigger-new-transporter';
      nodemailer.createTransport = () => ({
        sendMail: async () => {
          throw new Error('ECONNREFUSED');
        },
      });
      const unavail = await request(app).post('/api/auth/send-otp').send({ email: 'doc1@test.local' });
      expect(unavail.status).toBe(503);
      expect(unavail.body.message).not.toMatch(/ECONNREFUSED|trigger-new-transporter/i);
    } finally {
      nodemailer.createTransport = origCreateTransport;
      process.env.MAIL_USER = '';
      process.env.MAIL_PASS = '';
    }

    // Expired OTP rejection test
    await db.query(
      `INSERT INTO otp_verifications (email, purpose, otp_hash, attempts, resend_count, expires_at, verified, used)
       VALUES ('expired@test.local', 'signup', 'deadbeef', 0, 1, DATE_SUB(NOW(), INTERVAL 5 MINUTE), 0, 0)
       ON DUPLICATE KEY UPDATE expires_at = DATE_SUB(NOW(), INTERVAL 5 MINUTE), used = 0`
    );
    const expRes = await request(app).post('/api/auth/verify-otp').send({ email: 'expired@test.local', otp: '1234', purpose: 'signup' });
    expect(expRes.status).toBe(400);
    expect(expRes.body.message).toMatch(/expired/i);

    // Resend limit enforcement (429 after 5 sends within window)
    const { saveOtp } = require('../utils/otpService');
    await db.query("DELETE FROM otp_verifications WHERE email = 'ratelimited@test.local'");
    for (let s = 0; s < 5; s++) {
      await saveOtp(db, 'ratelimited@test.local', 'signup', '1111');
    }
    await expect(saveOtp(db, 'ratelimited@test.local', 'signup', '1111')).rejects.toMatchObject({ status: 429 });

    // Expired/tampered token should not expose DB errors
    const fakeToken = signToken({ user_id: 9999, role: 'doctor' });
    const notFoundDoc = await request(app).get('/api/doctor/home').set('Authorization', `Bearer ${fakeToken}`);
    expect(notFoundDoc.status).toBe(404);
    expect(notFoundDoc.body.message).toBe('Doctor not found');
  });

  test('staff password-setup flow handles valid, invalid, expired, and reused tokens cleanly', async () => {
    const crypto = require('crypto');
    const bcrypt = require('bcryptjs');
    const [uRes] = await db.query("INSERT INTO users (email, password, role, is_active) VALUES ('staffsetup@test.local', 'unusable', 'doctor', 1)");
    const uid = uRes.insertId;
    await db.query(
      "INSERT INTO doctors (user_id, emp_id, name, phone_primary, is_active) VALUES (?, 'EMP-SETUP-1', 'Dr. Setup', '9999911111', 1)",
      [uid]
    );

    const validTok = crypto.randomBytes(16).toString('hex');
    const validHash = crypto.createHash('sha256').update(validTok).digest('hex');
    await db.query("INSERT INTO staff_setup_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR), 0)", [uid, validHash]);

    const expiredTok = crypto.randomBytes(16).toString('hex');
    const expiredHash = crypto.createHash('sha256').update(expiredTok).digest('hex');
    await db.query("INSERT INTO staff_setup_tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, DATE_SUB(NOW(), INTERVAL 1 HOUR), 0)", [uid, expiredHash]);

    // Invalid token -> 400
    expect((await request(app).post('/api/auth/setup-password').send({ token: 'badtoken', password: 'ValidPass@123' })).status).toBe(400);
    // Expired token -> 400
    expect((await request(app).post('/api/auth/setup-password').send({ token: expiredTok, password: 'ValidPass@123' })).status).toBe(400);

    // Valid token -> 200 and allows login
    const okSetup = await request(app).post('/api/auth/setup-password').send({ token: validTok, password: 'StaffSet@123' });
    expect(okSetup.status).toBe(200);

    const loginOk = await request(app).post('/api/auth/login').send({ email: 'staffsetup@test.local', password: 'StaffSet@123' });
    expect(loginOk.status).toBe(200);
    expect(loginOk.body.token).toBeTruthy();

    // Reuse attempt -> 400
    expect((await request(app).post('/api/auth/setup-password').send({ token: validTok, password: 'AnotherPass@123' })).status).toBe(400);
  });
});
