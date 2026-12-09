const express = require('express');
const router = express.Router();
const {
  getAllDoctors,
  getDepartments,
  addDoctor,
  updateDoctor,
  deleteDoctor
} = require('../controllers/doctorController');

router.get('/departments', getDepartments);   // GET all departments (dropdown)
router.get('/', getAllDoctors);                // GET all doctors
router.post('/', addDoctor);                  // POST add doctor
router.put('/:id', updateDoctor);             // PUT update doctor
router.delete('/:id', deleteDoctor);          // DELETE soft delete doctor

module.exports = router;
