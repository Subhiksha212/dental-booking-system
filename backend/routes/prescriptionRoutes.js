const express = require('express');
const router = express.Router();
const { getPrescription, upsertPrescription } = require('../controllers/prescriptionController');

router.get('/:casesheetId', getPrescription);
router.put('/:casesheetId', upsertPrescription);

module.exports = router;
