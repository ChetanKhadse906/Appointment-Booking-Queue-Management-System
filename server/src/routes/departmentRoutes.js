const express = require('express');
const { body } = require('express-validator');
const { getAllDepartments, createDepartment } = require('../controllers/departmentController');
const { authenticate } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/rbac');
const { handleValidationErrors } = require('../middleware/validate');

const router = express.Router();

router.get('/', getAllDepartments);

router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  [
    body('name').trim().notEmpty().withMessage('Department name is required'),
    body('code').trim().notEmpty().withMessage('Department code is required'),
  ],
  handleValidationErrors,
  createDepartment
);

module.exports = router;
