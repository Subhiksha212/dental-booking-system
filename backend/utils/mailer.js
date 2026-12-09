const nodemailer = require('nodemailer');

let cachedTransporter = null;
let cachedCredKey = null;

const isSmtpConfigured = () => {
  const user = (process.env.MAIL_USER || '').trim();
  const pass = (process.env.MAIL_PASS || '').trim();
  return Boolean(user && pass);
};

const getTransporter = () => {
  const user = (process.env.MAIL_USER || '').trim();
  const pass = (process.env.MAIL_PASS || '').trim();
  const host = (process.env.MAIL_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.MAIL_PORT) || 587;
  const credKey = `${host}:${port}:${user}:${pass.length}`;

  if (!cachedTransporter || cachedCredKey !== credKey) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465,
      connectionTimeout: Number(process.env.MAIL_TIMEOUT_MS) || 10000,
      greetingTimeout: Number(process.env.MAIL_TIMEOUT_MS) || 10000,
      socketTimeout: Number(process.env.MAIL_SOCKET_TIMEOUT_MS) || 15000,
      auth: { user, pass },
    });
    cachedCredKey = credKey;
  }
  return cachedTransporter;
};

const sendMail = async (to, subject, html) => {
  if (!isSmtpConfigured()) {
    const err = new Error('Email service is not configured');
    err.code = 'SMTP_NOT_CONFIGURED';
    err.status = 503;
    throw err;
  }

  try {
    const transporter = getTransporter();
    return await transporter.sendMail({
      from: (process.env.MAIL_FROM || process.env.MAIL_USER).trim(),
      to,
      subject,
      html,
    });
  } catch (transportErr) {
    const err = new Error('Email delivery service unavailable');
    err.code = 'SMTP_UNAVAILABLE';
    err.status = 503;
    throw err;
  }
};

module.exports = { isSmtpConfigured, sendMail };
