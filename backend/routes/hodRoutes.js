const express = require('express');
const router = express.Router();
const { getPendingCount, getDoctorsList, getHodAppointments, getHodMyAppointments, createTransfer, getCasesheets, updateCasesheetStatus, getHodPatients, getHodReports, getForwardedPatients, updateForwardStatus } = require('../controllers/hodController');

router.get('/casesheets/pending-count', getPendingCount);
router.get('/reports',                  getHodReports);
router.get('/doctors-list',             getDoctorsList);
router.get('/appointments',             getHodAppointments);
router.get('/my-appointments',          getHodMyAppointments);
router.post('/transfer',                createTransfer);
router.get('/patients',                 getHodPatients);
router.get('/forwarded-patients',       getForwardedPatients);
router.patch('/forwarded-patients/:id/status', updateForwardStatus);
router.get('/casesheets',               getCasesheets);
router.patch('/casesheets/:id/status',  updateCasesheetStatus);

module.exports = router;
