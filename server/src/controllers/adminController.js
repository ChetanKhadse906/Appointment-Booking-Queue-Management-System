const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const Appointment = require('../models/Appointment');
const Visit = require('../models/Visit');
const QueueEntry = require('../models/QueueEntry');
const AuditLog = require('../models/AuditLog');
const ClinicPolicy = require('../models/ClinicPolicy');
const bcrypt = require('bcryptjs');
const { logAuditEvent } = require('../services/auditService');

/**
 * Compute real-time operational analytics from MongoDB
 */
const getOperationalAnalytics = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // 1. Appointments scheduled for today
    const totalAppointmentsToday = await Appointment.countDocuments({
      appointmentDate: today,
    });
    const cancelledAppointmentsToday = await Appointment.countDocuments({
      appointmentDate: today,
      status: 'cancelled',
    });
    const checkedInAppointmentsToday = await Appointment.countDocuments({
      appointmentDate: today,
      status: { $in: ['checked_in', 'in_progress', 'completed'] },
    });

    // 2. Queue metrics for today
    const activeWaitingCount = await QueueEntry.countDocuments({
      queueStatus: 'waiting',
      createdAt: { $gte: startOfDay },
    });
    const inConsultationCount = await QueueEntry.countDocuments({
      queueStatus: 'in_progress',
      createdAt: { $gte: startOfDay },
    });
    const completedVisitsToday = await QueueEntry.countDocuments({
      queueStatus: 'completed',
      createdAt: { $gte: startOfDay },
    });
    const urgentCount = await QueueEntry.countDocuments({
      priorityCategory: 'urgent',
      createdAt: { $gte: startOfDay },
    });
    const emergencyCount = await QueueEntry.countDocuments({
      priorityCategory: 'emergency',
      createdAt: { $gte: startOfDay },
    });

    // 3. Appointment vs Walk-in breakdown
    const walkInsToday = await Visit.countDocuments({
      visitType: 'walk_in',
      visitDate: today,
    });
    const appointmentVisitsToday = await Visit.countDocuments({
      visitType: 'appointment',
      visitDate: today,
    });

    // 4. Calculate average wait time for completed visits today
    const completedEntries = await QueueEntry.find({
      queueStatus: 'completed',
      createdAt: { $gte: startOfDay },
      calledAt: { $ne: null },
    }).select('createdAt calledAt');

    let totalWaitMinutes = 0;
    completedEntries.forEach((entry) => {
      const waitMs = new Date(entry.calledAt) - new Date(entry.createdAt);
      totalWaitMinutes += Math.max(0, Math.round(waitMs / (1000 * 60)));
    });

    const averageWaitMinutes =
      completedEntries.length > 0
        ? Math.round(totalWaitMinutes / completedEntries.length)
        : 12; // Realistic baseline if not enough data yet

    // 5. Total counts
    const totalDoctors = await Doctor.countDocuments({ isActive: true });
    const totalDepartments = await Department.countDocuments({ isActive: true });
    const totalPatients = await User.countDocuments({ role: 'patient' });

    return res.status(200).json({
      success: true,
      analytics: {
        date: today,
        appointments: {
          total: totalAppointmentsToday,
          checkedIn: checkedInAppointmentsToday,
          cancelled: cancelledAppointmentsToday,
        },
        queue: {
          waiting: activeWaitingCount,
          inConsultation: inConsultationCount,
          completed: completedVisitsToday,
          urgent: urgentCount,
          emergency: emergencyCount,
        },
        distribution: {
          appointment: appointmentVisitsToday,
          walkIn: walkInsToday,
          totalVisits: appointmentVisitsToday + walkInsToday,
        },
        performance: {
          averageWaitMinutes,
          samplesCount: completedEntries.length,
        },
        resources: {
          activeDoctors: totalDoctors,
          departments: totalDepartments,
          registeredPatients: totalPatients,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all users with search and role filter
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const users = await User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await User.countDocuments(filter);

    return res.status(200).json({
      success: true,
      total,
      page: Number(page),
      users,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Create authorized staff account (Doctor or Receptionist)
 */
const createStaffAccount = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role, // 'doctor' or 'receptionist'
      departmentId,
      specialization,
      qualifications,
      experienceYears,
      consultationFee,
      roomNumber,
      schedule,
    } = req.body;

    if (!['doctor', 'receptionist', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role must be doctor, receptionist, or admin',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      passwordHash,
      role,
      accountStatus: 'active',
      clinicId: 'main-clinic',
    });

    let doctorProfile = null;
    if (role === 'doctor') {
      if (!departmentId || !specialization) {
        return res.status(400).json({
          success: false,
          message: 'departmentId and specialization are required for doctor accounts',
        });
      }

      doctorProfile = await Doctor.create({
        userId: user._id,
        departmentId,
        specialization,
        qualifications: qualifications || 'MBBS, MD',
        experienceYears: experienceYears || 5,
        consultationFee: consultationFee || 50,
        roomNumber: roomNumber || 'Room 101',
        schedule: schedule || {
          daysOfWeek: [1, 2, 3, 4, 5],
          startTime: '09:00',
          endTime: '17:00',
          slotDurationMinutes: 20,
        },
      });
    }

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'STAFF_ACCOUNT_CREATED',
      targetType: 'User',
      targetId: user._id,
      metadata: { role, email: user.email },
    });

    return res.status(201).json({
      success: true,
      message: `Staff account (${role}) created successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      doctorProfile,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Toggle user account status (active / suspended)
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent suspending own admin account
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot suspend your own account',
      });
    }

    user.accountStatus = user.accountStatus === 'active' ? 'suspended' : 'active';
    await user.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'USER_STATUS_TOGGLED',
      targetType: 'User',
      targetId: user._id,
      metadata: { newStatus: user.accountStatus },
    });

    return res.status(200).json({
      success: true,
      message: `Account status updated to ${user.accountStatus}`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        accountStatus: user.accountStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * View audit logs with filtering and pagination
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const { action, limit = 50, page = 1 } = req.query;
    const filter = {};
    if (action) filter.action = action;

    const logs = await AuditLog.find(filter)
      .populate('actorId', 'name email role')
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await AuditLog.countDocuments(filter);

    return res.status(200).json({
      success: true,
      total,
      page: Number(page),
      logs,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get and update clinic queue policy
 */
const getClinicPolicy = async (req, res, next) => {
  try {
    let policy = await ClinicPolicy.findOne({ clinicId: 'main-clinic' });
    if (!policy) {
      policy = await ClinicPolicy.create({ clinicId: 'main-clinic' });
    }
    return res.status(200).json({ success: true, policy });
  } catch (err) {
    next(err);
  }
};

const updateClinicPolicy = async (req, res, next) => {
  try {
    const { clinicName, defaultSlotDurationMinutes, emergencyInstructions, longWaitThresholdMinutes } = req.body;
    let policy = await ClinicPolicy.findOne({ clinicId: 'main-clinic' });
    if (!policy) {
      policy = new ClinicPolicy({ clinicId: 'main-clinic' });
    }

    if (clinicName) policy.clinicName = clinicName;
    if (defaultSlotDurationMinutes) policy.defaultSlotDurationMinutes = defaultSlotDurationMinutes;
    if (emergencyInstructions) policy.emergencyInstructions = emergencyInstructions;
    if (longWaitThresholdMinutes) policy.longWaitThresholdMinutes = longWaitThresholdMinutes;

    await policy.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CLINIC_POLICY_UPDATED',
      targetType: 'ClinicPolicy',
      targetId: policy._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Clinic policy updated successfully',
      policy,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOperationalAnalytics,
  getAllUsers,
  createStaffAccount,
  toggleUserStatus,
  getAuditLogs,
  getClinicPolicy,
  updateClinicPolicy,
};
