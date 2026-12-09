const express = require('express');
const router = express.Router();
const {
  getPending,
  getCasesheetById,
  getDoctors,
  approveCasesheet,
  sendBackCasesheet,
  forwardCasesheet,
  getDashboardStats,
} = require('../controllers/intermediateController');

router.get('/pending', getPending);
router.get('/doctors', getDoctors);
router.get('/dashboard', getDashboardStats);
router.get('/casesheets/:id', getCasesheetById);
router.patch('/casesheets/:id/approve', approveCasesheet);
router.patch('/casesheets/:id/sendback', sendBackCasesheet);
router.post('/casesheets/:id/forward', forwardCasesheet);

module.exports = router;
