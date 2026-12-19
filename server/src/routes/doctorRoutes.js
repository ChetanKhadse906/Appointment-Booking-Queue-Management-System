const express = require('express');
const { getAllDoctors, getDoctorById, getDoctorSlots } = require('../controllers/doctorController');

const router = express.Router();

router.get('/', getAllDoctors);
router.get('/:id', getDoctorById);
router.get('/:id/slots', getDoctorSlots);

module.exports = router;
