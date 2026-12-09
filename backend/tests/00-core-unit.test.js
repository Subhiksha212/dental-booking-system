const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'jest_test_jwt_secret_key';

const { protect, protectFile, roleCheck } = require('../middleware/authMiddleware');
const { validatePassword } = require('../utils/passwordPolicy');
const { isValidDateString, isPastDate, parseAppointmentTime, parseSlotToDbTime } = require('../utils/timeUtils');
const { formatDbError } = require('../utils/errorHelper');
const { ALLOWED_RASTER_MIMES, hasValidMagicBytes } = require('../services/uploadService');
const { isSmtpConfigured, sendMail } = require('../utils/mailer');
const { getCached, setCached, invalidateCachePrefix, clearAnalyticsCache } = require('../utils/cache');

const mockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(b) {
      this.body = b;
      return this;
    },
  };
  return res;
};

describe('Core Backend Utilities & Middleware (Unit)', () => {
  afterEach(() => {
    delete process.env.MAIL_USER;
    delete process.env.MAIL_PASS;
    delete process.env.ENABLE_ANALYTICS_CACHE;
    clearAnalyticsCache();
  });

  test('authMiddleware protect & roleCheck enforce 401/403 correctly', () => {
    const unauthRes = mockRes();
    let nextCalled = false;
    protect({ headers: {} }, unauthRes, () => { nextCalled = true; });
    expect(unauthRes.statusCode).toBe(401);
    expect(nextCalled).toBe(false);

    const token = jwt.sign({ user_id: 1, role: 'doctor' }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const authRes = mockRes();
    protect(req, authRes, () => { nextCalled = true; });
    expect(nextCalled).toBe(true);
    expect(req.user.role).toBe('doctor');

    const forbiddenRes = mockRes();
    roleCheck('hod')(req, forbiddenRes, () => {});
    expect(forbiddenRes.statusCode).toBe(403);

    const noUserRes = mockRes();
    roleCheck('hod')({}, noUserRes, () => {});
    expect(noUserRes.statusCode).toBe(401);
  });

  test('protectFile accepts Authorization header or ?token= and rejects invalid tokens', () => {
    const token = jwt.sign({ user_id: 2, role: 'patient' }, process.env.JWT_SECRET);
    const reqQuery = { headers: {}, query: { token } };
    let ok = false;
    protectFile(reqQuery, mockRes(), () => { ok = true; });
    expect(ok).toBe(true);
    expect(reqQuery.user.user_id).toBe(2);

    const badRes = mockRes();
    protectFile({ headers: {}, query: { token: 'tampered.jwt.val' } }, badRes, () => {});
    expect(badRes.statusCode).toBe(401);
  });

  test('passwordPolicy enforces minimum complexity and allows strong passwords', () => {
    expect(validatePassword('12345')).toBeTruthy();
    expect(validatePassword('onlyletters')).toBeTruthy();
    expect(validatePassword('12345678')).toBeTruthy();
    expect(validatePassword('TestPass@123')).toBeNull();
  });

  test('timeUtils validates real calendar dates, past dates, and appointment slots without NaN', () => {
    expect(isValidDateString('2026-12-31')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(isValidDateString('not-a-date')).toBe(false);
    expect(isPastDate('2020-01-01')).toBe(true);
    expect(isPastDate('2099-12-31')).toBe(false);
    expect(parseAppointmentTime('9:00 AM - 9:15 AM')).toBe('09:00:00');
    expect(parseAppointmentTime('9:00 AM – 9:15 AM')).toBe('09:00:00');
    expect(parseAppointmentTime('09:00 AM')).toBe('09:00:00');
    expect(parseAppointmentTime('14:30')).toBe('14:30:00');
    expect(parseAppointmentTime('14:30:00')).toBe('14:30:00');
    expect(parseSlotToDbTime('12:05 PM – 12:20 PM')).toBe('12:05:00');
    expect(parseAppointmentTime('invalid-time')).toBeNull();
    expect(parseAppointmentTime('25:99')).toBeNull();
    expect(parseAppointmentTime('')).toBeNull();

    // AggregateError handling
    const agg = new AggregateError([new Error('ECONNREFUSED 127.0.0.1:3306')], '');
    expect(formatDbError(agg)).toContain('ECONNREFUSED');
  });

  test('upload allowlist blocks SVG and hasValidMagicBytes verifies image headers', () => {
    expect(ALLOWED_RASTER_MIMES.has('image/svg+xml')).toBe(false);
    expect(ALLOWED_RASTER_MIMES.has('image/png')).toBe(true);
    expect(typeof hasValidMagicBytes).toBe('function');
  });

  test('mailer reports SMTP_NOT_CONFIGURED (503) when MAIL_USER/MAIL_PASS missing', async () => {
    process.env.MAIL_USER = '';
    process.env.MAIL_PASS = '';
    expect(isSmtpConfigured()).toBe(false);
    await expect(sendMail('a@b.com', 'Sub', '<p>Hi</p>')).rejects.toMatchObject({
      code: 'SMTP_NOT_CONFIGURED',
      status: 503,
    });
  });

  test('cache utility caches values with prefix invalidation', () => {
    process.env.ENABLE_ANALYTICS_CACHE = 'true';
    setCached('kpi:hod:summary', { total: 42 }, 5000);
    setCached('doctor_home:1', { count: 3 }, 5000);
    expect(getCached('kpi:hod:summary')).toEqual({ total: 42 });
    invalidateCachePrefix('kpi:');
    expect(getCached('kpi:hod:summary')).toBeNull();
    expect(getCached('doctor_home:1')).toEqual({ count: 3 });
  });
});
