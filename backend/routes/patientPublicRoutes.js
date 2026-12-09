const express = require('express');
const router = express.Router();
const { protect, roleCheck } = require('../middleware/authMiddleware');
const {
  registerPatient, loginPatient,
  getPatientByPatientId, getPatientByDbId,
  sendProfileOtp, updatePatient, checkEmailExists,
  getPatientHistory, getCaseSummary, forgotPassword, resetPassword,
  getPatientPrescription, getDepartments, getDoctorsByDepartment,
} = require('../controllers/patientPublicController');

// Public auth / lookup endpoints
router.post('/register', registerPatient);
router.post('/login', loginPatient);
router.post('/check-email', checkEmailExists);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/departments', getDepartments);
router.get('/doctors/by-department/:deptId', getDoctorsByDepartment);

// Protected patient/clinical endpoints (JWT + ownership enforced in controller)
router.post('/send-profile-otp', protect, roleCheck('patient'), sendProfileOtp);
router.get('/by-patient-id/:patientId', protect, getPatientByPatientId);
router.get('/history/:patientDbId', protect, getPatientHistory);
router.get('/casesheet-summary/:caseSheetId', protect, getCaseSummary);
router.get('/prescription/:prescriptionId', protect, getPatientPrescription);
router.get('/:id', protect, getPatientByDbId);
router.patch('/:id', protect, updatePatient);

module.exports = router;
