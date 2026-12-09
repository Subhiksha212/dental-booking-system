const express = require('express');
const router = express.Router();
const {
  getDoctorHome,
  getDoctorCasesheets,
  getRedoCount,
  getDoctorAppointments,
  getDoctorPerformance,
  getDoctorTransfers,
  getDoctorPatients,
  getDoctorSlots,
  getCasesheetById,
  getPatientCaseHistory,
  getDoctorReports,
  getForwardedPatients,
  updateForwardStatus
} = require('../controllers/doctorDashboardController');

router.get('/home',                                getDoctorHome);
router.get('/reports',                             getDoctorReports);
router.get('/casesheets/redo-count',               getRedoCount);
router.get('/casesheets',                          getDoctorCasesheets);
router.get('/appointments',                        getDoctorAppointments);
router.get('/performance',                         getDoctorPerformance);
router.get('/transfers',                           getDoctorTransfers);
router.get('/patients',                            getDoctorPatients);
router.get('/forwarded-patients',                  getForwardedPatients);
router.patch('/forwarded-patients/:id/status',     updateForwardStatus);
router.get('/slots',                               getDoctorSlots);
router.get('/patients/:patientId/case-history',    getPatientCaseHistory);
router.get('/casesheets/:id',                      getCasesheetById);

module.exports = router;
