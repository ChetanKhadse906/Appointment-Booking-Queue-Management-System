const express = require('express');
const { body } = require('express-validator');
const {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getTodayAppointments,
  cancelAppointment,
  checkInAppointment,
} = require('../controllers/appointmentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorizeRoles('patient'),
  [
    body('doctorId').isMongoId().withMessage('Valid doctorId is required'),
    body('appointmentDate').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('appointmentDate must be formatted as YYYY-MM-DD'),
    body('startTime').matches(/^\d{2}:\d{2}$/).withMessage('startTime must be formatted as HH:mm'),
  ],
  handleValidationErrors,
  bookAppointment
);

router.get('/my', authorizeRoles('patient'), getMyAppointments);

router.get('/doctor', authorizeRoles('doctor'), getDoctorAppointments);

router.get('/today', authorizeRoles('receptionist', 'admin'), getTodayAppointments);

router.patch('/:id/cancel', cancelAppointment);

router.patch('/:id/check-in', authorizeRoles('patient', 'receptionist', 'admin'), checkInAppointment);

module.exports = router;
