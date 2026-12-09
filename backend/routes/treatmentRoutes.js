const express = require('express');
const router = express.Router();
const { roleCheck } = require('../middleware/authMiddleware');
const { startSession, getSession, completeSession, getHistory, hodGetAll, hodGetDoctors } = require('../controllers/treatmentController');

router.post('/start',                  roleCheck('junior_resident'), startSession);
router.get('/active/:appointmentId',   roleCheck('junior_resident', 'hod'), getSession);
router.put('/complete/:appointmentId', roleCheck('junior_resident'), completeSession);
router.get('/history',                 roleCheck('junior_resident', 'doctor'), getHistory);
router.get('/hod/all',                 roleCheck('hod'), hodGetAll);
router.get('/hod/doctors',             roleCheck('hod'), hodGetDoctors);

module.exports = router;
