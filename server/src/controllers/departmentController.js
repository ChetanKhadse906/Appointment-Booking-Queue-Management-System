const Department = require('../models/Department');
const { logAuditEvent } = require('../services/auditService');

const getAllDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find({ isActive: true }).sort({ name: 1 });
    return res.status(200).json({
      success: true,
      count: departments.length,
      departments,
    });
  } catch (err) {
    next(err);
  }
};

const createDepartment = async (req, res, next) => {
  try {
    const { name, code, description, floor } = req.body;
    const department = await Department.create({
      name,
      code,
      description,
      floor,
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DEPARTMENT_CREATED',
      targetType: 'Department',
      targetId: department._id,
      metadata: { code, name },
    });

    return res.status(201).json({
      success: true,
      message: 'Department created successfully',
      department,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllDepartments,
  createDepartment,
};
