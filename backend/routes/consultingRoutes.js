const express = require('express');
const router = express.Router();
const { protect, roleCheck } = require('../middleware/authMiddleware');
const {
  sendRequest,
  getMyRequests,
  getInbox,
  replyToRequest,
  getPendingCount,
} = require('../controllers/consultingController');

router.post('/send',         protect, roleCheck('intermediate_op', 'junior_resident', 'doctor', 'hod'), sendRequest);
router.get('/my-requests',   protect, roleCheck('intermediate_op', 'junior_resident', 'doctor', 'hod'), getMyRequests);
router.get('/inbox',         protect, roleCheck('doctor', 'hod'), getInbox);
router.put('/reply/:id',     protect, roleCheck('doctor', 'hod'), replyToRequest);
router.get('/pending-count', protect, roleCheck('intermediate_op', 'junior_resident', 'doctor', 'hod'), getPendingCount);

module.exports = router;
