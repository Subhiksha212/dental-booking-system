const express = require('express');
const router = express.Router();
const {
  getPatientDistribution,
  getGenderBasis,
  getReferralStatus,
  getPatientCategory,
  getMonthlyPatients,
  getTreatmentType
} = require('../controllers/chartsController');

router.get('/patient-distribution', getPatientDistribution);
router.get('/gender',               getGenderBasis);
router.get('/referral-status',      getReferralStatus);
router.get('/patient-category',     getPatientCategory);
router.get('/monthly-patients',     getMonthlyPatients);
router.get('/treatment-type',       getTreatmentType);

module.exports = router;
