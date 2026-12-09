const express = require('express');
const router = express.Router();
const { getKpiCards } = require('../controllers/kpiController');

router.get('/', getKpiCards);   // GET all KPI card values

module.exports = router;
