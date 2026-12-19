const express = require('express');
const { body } = require('express-validator');
const { registerWalkIn, searchPatients, getTodayWalkIns } = require('../controllers/walkInController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('receptionist', 'admin'));

router.get('/search-patient', searchPatients);
router.get('/', getTodayWalkIns);

router.post(
  '/',
  [
    body('doctorId').isMongoId().withMessage('Valid doctorId is required'),
  ],
  handleValidationErrors,
  registerWalkIn
);

module.exports = router;
