const express = require('express');
const router = express.Router();
const { getDoctorList, getDoctorAnalysis, getOldVsNewChart } = require('../controllers/analysisController');

router.get('/doctors', getDoctorList);       // GET doctors dropdown list
router.get('/stats', getDoctorAnalysis);     // GET total cases, patients, approved, redo
router.get('/chart', getOldVsNewChart);      // GET old vs new patients chart data

module.exports = router;
