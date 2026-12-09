const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const MAX_OTP_ATTEMPTS = 5;
const MAX_OTP_RESENDS = 5;
const RESEND_WINDOW_MS = 15 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;

const getHmacSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required for OTP verification');
  }
  return process.env.JWT_SECRET;
};

const hashOtp = (email, purpose, code) =>
  crypto
    .createHmac('sha256', getHmacSecret())
    .update(`${String(email).toLowerCase().trim()}:${purpose}:${String(code).trim()}`)
    .digest('hex');

const issueVerificationToken = (email, purpose) =>
  jwt.sign(
    {
      type: 'otp_verified',
      email: String(email).toLowerCase().trim(),
      purpose,
    },
    getHmacSecret(),
    { expiresIn: '15m' }
  );

/**
 * Persists a newly generated OTP hash in MySQL with resend rate-limiting.
 */
const saveOtp = async (db, email, purpose, code, ttlMs = OTP_TTL_MS) => {
  const cleanEmail = String(email).toLowerCase().trim();
  const [[existing]] = await db.query(
    'SELECT resend_count, last_sent_at FROM otp_verifications WHERE email = ? AND purpose = ?',
    [cleanEmail, purpose]
  );

  let nextResendCount = 1;
  if (existing && existing.last_sent_at) {
    const elapsed = Date.now() - new Date(existing.last_sent_at).getTime();
    if (elapsed < RESEND_WINDOW_MS) {
      if (Number(existing.resend_count) >= MAX_OTP_RESENDS) {
        const err = new Error('Too many OTP requests. Please try again later.');
        err.status = 429;
        throw err;
      }
      nextResendCount = Number(existing.resend_count) + 1;
    }
  }

  const otpHash = hashOtp(cleanEmail, purpose, code);
  const expiresAt = new Date(Date.now() + ttlMs);

  await db.query(
    `INSERT INTO otp_verifications
       (email, purpose, otp_hash, attempts, resend_count, last_sent_at, expires_at, verified, used)
     VALUES (?, ?, ?, 0, ?, NOW(), ?, 0, 0)
     ON DUPLICATE KEY UPDATE
       otp_hash = VALUES(otp_hash),
       attempts = 0,
       resend_count = VALUES(resend_count),
       last_sent_at = NOW(),
       expires_at = VALUES(expires_at),
       verified = 0,
       used = 0`,
    [cleanEmail, purpose, otpHash, nextResendCount, expiresAt]
  );
};

const deleteOtp = async (db, email, purpose) => {
  const cleanEmail = String(email).toLowerCase().trim();
  await db.query('DELETE FROM otp_verifications WHERE email = ? AND purpose = ?', [cleanEmail, purpose]);
};

/**
 * Verifies an OTP code from MySQL, enforcing expiration and max attempt lockout.
 * Returns a short-lived signed verification token on success.
 */
const verifyOtpCode = async (db, email, purpose, rawOtp) => {
  const cleanEmail = String(email).toLowerCase().trim();
  const cleanOtp = String(rawOtp ?? '').trim();

  const [[record]] = await db.query(
    'SELECT id, otp_hash, attempts, expires_at, used FROM otp_verifications WHERE email = ? AND purpose = ?',
    [cleanEmail, purpose]
  );

  if (!record || record.used) {
    return { ok: false, status: 400, message: 'No OTP sent for this email' };
  }
  if (Date.now() > new Date(record.expires_at).getTime()) {
    await deleteOtp(db, cleanEmail, purpose);
    return { ok: false, status: 400, message: 'OTP has expired. Please request a new one.' };
  }

  const expectedHash = hashOtp(cleanEmail, purpose, cleanOtp);
  if (record.otp_hash !== expectedHash) {
    const attempts = Number(record.attempts || 0) + 1;
    if (attempts >= MAX_OTP_ATTEMPTS) {
      await deleteOtp(db, cleanEmail, purpose);
      return { ok: false, status: 429, message: 'Too many invalid attempts. Please request a new OTP.' };
    }
    await db.query('UPDATE otp_verifications SET attempts = ? WHERE id = ?', [attempts, record.id]);
    return { ok: false, status: 400, message: 'Invalid OTP' };
  }

  await db.query('UPDATE otp_verifications SET verified = 1, attempts = 0 WHERE id = ?', [record.id]);
  const otpVerificationToken = issueVerificationToken(cleanEmail, purpose);
  return { ok: true, otpVerificationToken };
};

/**
 * Checks if OTP is verified & unconsumed (or validates signed otpVerificationToken)
 * and atomically marks it used=1 so it cannot be replayed.
 */
const consumeVerifiedOtp = async (db, email, purpose, token = null) => {
  const cleanEmail = String(email).toLowerCase().trim();

  if (token) {
    let decoded;
    try {
      decoded = jwt.verify(token, getHmacSecret());
    } catch {
      return { ok: false, status: 403, message: 'Invalid or expired OTP verification token' };
    }
    if (decoded.type !== 'otp_verified' || decoded.email !== cleanEmail || decoded.purpose !== purpose) {
      return { ok: false, status: 403, message: 'OTP verification token does not match this request' };
    }
  }

  const [result] = await db.query(
    `UPDATE otp_verifications
     SET used = 1
     WHERE email = ? AND purpose = ? AND verified = 1 AND used = 0 AND expires_at > NOW()`,
    [cleanEmail, purpose]
  );

  if (!result || result.affectedRows === 0) {
    return { ok: false, status: 403, message: 'OTP verification required or already used' };
  }
  return { ok: true };
};

module.exports = {
  MAX_OTP_ATTEMPTS,
  MAX_OTP_RESENDS,
  saveOtp,
  deleteOtp,
  verifyOtpCode,
  consumeVerifiedOtp,
  issueVerificationToken,
};
