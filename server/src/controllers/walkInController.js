const User = require('../models/User');
const PatientProfile = require('../models/PatientProfile');
const Doctor = require('../models/Doctor');
const Visit = require('../models/Visit');
const QueueEntry = require('../models/QueueEntry');
const bcrypt = require('bcryptjs');
const { generateTokenNumber } = require('../services/queueService');
const { logAuditEvent } = require('../services/auditService');

/**
 * Register a walk-in patient (Receptionist or Admin only)
 */
const registerWalkIn = async (req, res, next) => {
  try {
    const {
      patientId,
      newPatient, // { name, email, phone, gender, dob }
      doctorId,
      departmentId,
      notes,
    } = req.body;

    let targetPatientId = patientId;

    // If new patient needs to be created on arrival
    if (!targetPatientId && newPatient) {
      const email = (newPatient.email && newPatient.email.trim()) 
        ? newPatient.email.trim().toLowerCase() 
        : `walkin.${Date.now()}.${Math.floor(Math.random() * 1000)}@careflow.com`;
      const existing = await User.findOne({ email });

      if (existing) {
        targetPatientId = existing._id;
      } else {
        const dummyPasswordHash = await bcrypt.hash('CareFlowWalkIn@2026', 10);
        const createdUser = await User.create({
          name: newPatient.name,
          email,
          phone: newPatient.phone || '',
          passwordHash: dummyPasswordHash,
          role: 'patient',
          accountStatus: 'active',
        });

        await PatientProfile.create({
          userId: createdUser._id,
          gender: newPatient.gender || 'prefer_not_to_say',
          dob: newPatient.dob ? new Date(newPatient.dob) : undefined,
        });

        targetPatientId = createdUser._id;
      }
    }

    if (!targetPatientId) {
      return res.status(400).json({
        success: false,
        message: 'Patient details or an existing patientId must be provided',
      });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Selected doctor is not active or available',
      });
    }

    const todayDate = new Date().toISOString().slice(0, 10);

    // Prevent duplicate active walk-in visit for the same patient today
    const activeVisit = await Visit.findOne({
      patientId: targetPatientId,
      visitDate: todayDate,
      status: { $in: ['waiting', 'called', 'in_consultation'] },
    });

    if (activeVisit) {
      return res.status(409).json({
        success: false,
        message: 'This patient already has an active visit in the queue for today.',
      });
    }

    // Create Visit
    const visit = await Visit.create({
      patientId: targetPatientId,
      doctorId,
      departmentId: departmentId || doctor.departmentId,
      clinicId: doctor.clinicId,
      visitType: 'walk_in',
      visitDate: todayDate,
      arrivalTime: new Date(),
      status: 'waiting',
      createdBy: req.user._id,
      notes: notes || '',
    });

    // Generate Walk-in Token (e.g. W-001)
    const tokenNumber = await generateTokenNumber('walk_in', doctor.clinicId);

    // Create Queue Entry
    const queueEntry = await QueueEntry.create({
      visitId: visit._id,
      patientId: targetPatientId,
      doctorId,
      departmentId: departmentId || doctor.departmentId,
      clinicId: doctor.clinicId,
      tokenNumber,
      priorityCategory: 'standard',
      queueStatus: 'waiting',
    });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'WALK_IN_REGISTERED',
      targetType: 'QueueEntry',
      targetId: queueEntry._id,
      metadata: { tokenNumber, patientId: targetPatientId, doctorId },
    });

    const populatedEntry = await QueueEntry.findById(queueEntry._id)
      .populate('patientId', 'name email phone')
      .populate('departmentId', 'name code floor')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' },
      });

    // Real-time broadcast
    if (req.io) {
      req.io.to(`doctor:${doctorId}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
    }

    return res.status(201).json({
      success: true,
      message: 'Walk-in patient registered and queue token generated',
      tokenNumber,
      queueEntry: populatedEntry,
      visit,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Search patients for receptionist lookup
 */
const searchPatients = async (req, res, next) => {
  try {
    const { query } = req.query;
    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least 2 characters to search',
      });
    }

    const regex = new RegExp(query.trim(), 'i');
    const users = await User.find({
      role: 'patient',
      $or: [{ name: regex }, { email: regex }, { phone: regex }],
    })
      .select('name email phone createdAt')
      .limit(10);

    return res.status(200).json({
      success: true,
      patients: users,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get all walk-in visits for today
 */
const getTodayWalkIns = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const filter = { visitType: 'walk_in', visitDate: today };

    if (req.query.departmentId) {
      filter.departmentId = req.query.departmentId;
    }
    if (req.query.doctorId) {
      filter.doctorId = req.query.doctorId;
    }

    const visits = await Visit.find(filter)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' },
      })
      .populate('departmentId', 'name code')
      .sort({ arrivalTime: -1 });

    return res.status(200).json({
      success: true,
      count: visits.length,
      visits,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerWalkIn,
  searchPatients,
  getTodayWalkIns,
};
