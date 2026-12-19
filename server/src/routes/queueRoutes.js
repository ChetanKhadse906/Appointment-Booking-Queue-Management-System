const express = require('express');
const { body } = require('express-validator');
const {
  getMyQueue,
  getDoctorQueue,
  callPatient,
  startConsultation,
  completeConsultation,
  updatePriority,
} = require('../controllers/queueController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

// Patient tracks their own queue ticket
router.get('/my', authorizeRoles('patient'), getMyQueue);

// Doctor or staff views doctor queue
router.get('/doctor/:doctorId', authorizeRoles('doctor', 'receptionist', 'admin'), getDoctorQueue);

// Doctor calls patient
router.patch('/:id/call', authorizeRoles('doctor', 'receptionist', 'admin'), callPatient);

// Doctor starts consultation
router.patch('/:id/start', authorizeRoles('doctor', 'admin'), startConsultation);

// Doctor completes consultation
router.patch('/:id/complete', authorizeRoles('doctor', 'admin'), completeConsultation);

// Priority update (Clinical staff only: Doctor or Admin)
router.patch(
  '/:id/priority',
  authorizeRoles('doctor', 'admin'),
  [
    body('priorityCategory').isIn(['emergency', 'urgent', 'standard']).withMessage('Must be emergency, urgent, or standard'),
  ],
  handleValidationErrors,
  updatePriority
);

module.exports = router;
