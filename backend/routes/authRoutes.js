const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { login } = require('../controllers/authController');
const {
  sendOtp,
  verifyOtp,
  resetPassword,
  sendSignupOtp,
  setupStaffPassword,
} = require('../controllers/resetController');

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_SEND_LIMIT_MAX) || 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many OTP requests. Please try again later.' },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_VERIFY_LIMIT_MAX) || 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many verification attempts. Please try again later.' },
});

router.post('/login',           login);
router.post('/send-otp',        otpSendLimiter, sendOtp);
router.post('/send-signup-otp', otpSendLimiter, sendSignupOtp);
router.post('/verify-otp',      otpVerifyLimiter, verifyOtp);
router.post('/reset-password',  resetPassword);
router.post('/setup-password',  setupStaffPassword);

module.exports = router;
