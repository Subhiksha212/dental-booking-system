const express = require('express');
const router = express.Router();
const {
  getNewPatients,
  getFollowups,
  getCasesheets,
  getDashboardStats,
  getCasesheetById,
  completeCasesheet,
} = require('../controllers/juniorController');

router.get('/patients', getNewPatients);
router.get('/followups', getFollowups);
router.get('/casesheets', getCasesheets);
router.get('/casesheets/:id', getCasesheetById);
router.patch('/casesheets/:id/complete', completeCasesheet);
router.get('/dashboard', getDashboardStats);

module.exports = router;
