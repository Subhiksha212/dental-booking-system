const express = require('express');
const router = express.Router();
const { createCasesheet, savePage1, savePage2, savePage3 } = require('../controllers/casesheetController');

router.post('/',           createCasesheet);
router.put('/:id/page1',   savePage1);
router.put('/:id/page2',   savePage2);
router.put('/:id/page3',   savePage3);

module.exports = router;
