const db = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const mailer = require('../utils/mailer');
const { validatePassword } = require('../utils/passwordPolicy');
const { formatDbError } = require('../utils/errorHelper');
const { saveOtp, deleteOtp, verifyOtpCode, consumeVerifiedOtp } = require('../utils/otpService');

const generate4DigitOtp = () => String(crypto.randomInt(1000, 10000));

// POST /api/auth/send-otp
const sendOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
  if (typeof mailer.isSmtpConfigured === 'function' && !mailer.isSmtpConfigured()) {
    return res.status(503).json({ success: false, message: 'Email service is not configured' });
  }

  try {
    const [users] = await db.query(
      'SELECT id FROM users WHERE email = ? AND is_active = TRUE',
      [email]
    );
    // Uniform response to prevent email enumeration
    if (!users.length) {
      return res.json({ success: true, message: 'If an account exists for this email, an OTP has been sent.' });
    }

    const code = generate4DigitOtp();
    await saveOtp(db, email, 'reset', code);

    await mailer.sendMail(
      email,
      'Your OTP – Dental Clinic',
      `
        <div style="font-family:sans-serif;max-width:400px;margin:auto;padding:24px;border:1px solid #e0e0e0;border-radius:8px">
          <h2 style="color:#2f8f83">Password Reset OTP</h2>
          <p>Use the code below to reset your password. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#1a1a1a;margin:24px 0">${code}</div>
          <p style="color:#888;font-size:13px">If you did not request this, ignore this email.</p>
        </div>
      `
    );

    res.json({ success: true, message: 'If an account exists for this email, an OTP has been sent.' });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ success: false, message: err.message });
    }
    try { await deleteOtp(db, email, 'reset'); } catch (_) {}
    const status = err.status || 503;
    const message = err.code === 'SMTP_NOT_CONFIGURED'
      ? 'Email service is not configured'
      : 'Email delivery service is currently unavailable. Please try again later.';
    res.status(status).json({ success: false, message });
  }
};

// POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
  try {
    const { email, otp, purpose: requestedPurpose } = req.body;
    const cleanOtp = String(otp ?? '').trim();
    if (!email || !cleanOtp) return res.status(400).json({ success: false, message: 'Email and OTP required' });

    let purpose = ['signup', 'reset'].includes(requestedPurpose) ? requestedPurpose : null;
    if (!purpose) {
      const cleanEmail = String(email).toLowerCase().trim();
      const [[latest]] = await db.query(
        `SELECT purpose FROM otp_verifications
         WHERE email = ? AND purpose IN ('signup', 'reset') AND used = 0
         ORDER BY last_sent_at DESC LIMIT 1`,
        [cleanEmail]
      );
      purpose = latest ? latest.purpose : 'reset';
    }

    const result = await verifyOtpCode(db, email, purpose, cleanOtp);
    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }

    res.json({
      success: true,
      message: 'OTP verified',
      purpose,
      otpVerificationToken: result.otpVerificationToken,
    });
  } catch (err) {
    console.error('verifyOtp error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { email, password, otpVerificationToken } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });

  const pwErr = validatePassword(password);
  if (pwErr) return res.status(400).json({ success: false, message: pwErr });

  try {
    const check = await consumeVerifiedOtp(db, email, 'reset', otpVerificationToken || null);
    if (!check.ok) {
      return res.status(400).json({ success: false, message: 'OTP not verified' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await db.query('UPDATE users SET password = ? WHERE email = ?', [hashed, email]);
    res.json({ success: true, message: 'Password reset successful' });
  } catch (err) {
    console.error('resetPassword error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// POST /api/auth/send-signup-otp  (email not in DB yet — no existence check)
const sendSignupOtp = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
  if (typeof mailer.isSmtpConfigured === 'function' && !mailer.isSmtpConfigured()) {
    return res.status(503).json({ success: false, message: 'Email service is not configured' });
  }

  try {
    const code = generate4DigitOtp();
    await saveOtp(db, email, 'signup', code);

    await mailer.sendMail(
      email,
      'Your OTP – Dental Clinic Sign Up',
      `
        <div style="font-family:sans-serif;max-width:400px;margin:auto;padding:24px;border:1px solid #e0e0e0;border-radius:8px">
          <h2 style="color:#2f8f83">Verify Your Email</h2>
          <p>Use this code to complete your sign up. It expires in <strong>10 minutes</strong>.</p>
          <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#1a1a1a;margin:24px 0">${code}</div>
          <p style="color:#888;font-size:13px">If you did not request this, ignore this email.</p>
        </div>
      `
    );

    res.json({ success: true, message: 'OTP sent to your email' });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({ success: false, message: err.message });
    }
    console.error('sendSignupOtp error:', formatDbError(err));
    try { await deleteOtp(db, email, 'signup'); } catch (_) {}
    const status = err.status || 503;
    const message = err.code === 'SMTP_NOT_CONFIGURED'
      ? 'Email service is not configured'
      : 'Email delivery service is currently unavailable. Please try again later.';
    res.status(status).json({ success: false, message });
  }
};

// POST /api/auth/setup-password — first-time password setup for newly provisioned staff
const setupStaffPassword = async (req, res) => {
  const { token, password } = req.body;
  if (!token || !password) {
    return res.status(400).json({ success: false, message: 'Setup token and password are required' });
  }

  const pwErr = validatePassword(password);
  if (pwErr) return res.status(400).json({ success: false, message: pwErr });

  try {
    const tokenHash = crypto.createHash('sha256').update(String(token).trim()).digest('hex');

    const result = await db.withTransaction(async (conn) => {
      const [[row]] = await conn.query(
        'SELECT id, user_id, expires_at, used FROM staff_setup_tokens WHERE token_hash = ? FOR UPDATE',
        [tokenHash]
      );
      if (!row || row.used) {
        return { ok: false, status: 400, message: 'Invalid or already used setup token' };
      }
      if (Date.now() > new Date(row.expires_at).getTime()) {
        return { ok: false, status: 400, message: 'Setup token has expired' };
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      await conn.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, row.user_id]);
      await conn.query('UPDATE staff_setup_tokens SET used = 1 WHERE id = ?', [row.id]);
      return { ok: true };
    });

    if (!result.ok) {
      return res.status(result.status).json({ success: false, message: result.message });
    }
    res.json({ success: true, message: 'Password configured successfully. You can now log in.' });
  } catch (err) {
    console.error('setupStaffPassword error:', formatDbError(err));
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  sendOtp,
  verifyOtp,
  resetPassword,
  sendSignupOtp,
  setupStaffPassword,
};
