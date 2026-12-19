const express = require('express');
const { body } = require('express-validator');
const {
  getOperationalAnalytics,
  getAllUsers,
  createStaffAccount,
  toggleUserStatus,
  getAuditLogs,
  getClinicPolicy,
  updateClinicPolicy,
} = require('../controllers/adminController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('admin'));

router.get('/analytics', getOperationalAnalytics);
router.get('/users', getAllUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.get('/audit-logs', getAuditLogs);
router.get('/policy', getClinicPolicy);
router.put('/policy', updateClinicPolicy);

router.post(
  '/staff',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['doctor', 'receptionist', 'admin']).withMessage('Role must be doctor, receptionist, or admin'),
  ],
  handleValidationErrors,
  createStaffAccount
);

module.exports = router;
