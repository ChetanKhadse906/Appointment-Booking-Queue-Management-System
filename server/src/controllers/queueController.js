const QueueEntry = require('../models/QueueEntry');
const Visit = require('../models/Visit');
const Doctor = require('../models/Doctor');
const queueService = require('../services/queueService');
const { logAuditEvent } = require('../services/auditService');

/**
 * Get active queue status for the currently authenticated patient
 */
const getMyQueue = async (req, res, next) => {
  try {
    const queueData = await queueService.getPatientActiveQueue(req.user._id);
    if (!queueData) {
      return res.status(200).json({
        success: true,
        hasActiveQueue: false,
        message: 'No active queue ticket found for today',
      });
    }

    return res.status(200).json({
      success: true,
      hasActiveQueue: true,
      queue: queueData,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get doctor's live queue (in progress, called, waiting list with dynamic positions)
 */
const getDoctorQueue = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const data = await queueService.getDoctorQueueData(doctorId);

    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Doctor calls a patient
 */
const callPatient = async (req, res, next) => {
  try {
    const { id } = req.params;
    const entry = await QueueEntry.findById(id).populate('doctorId');

    if (!entry) {
      return res.status(404).json({ success: false, message: 'Queue entry not found' });
    }

    // Role safety check: doctor must be calling their own patient
    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || entry.doctorId._id.toString() !== doctor._id.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden: You can only call patients in your own queue.' });
      }
    }

    entry.queueStatus = 'called';
    entry.calledAt = new Date();
    await entry.save();

    await Visit.findByIdAndUpdate(entry.visitId, { status: 'called' });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PATIENT_CALLED',
      targetType: 'QueueEntry',
      targetId: entry._id,
      metadata: { tokenNumber: entry.tokenNumber },
    });

    if (req.io) {
      req.io.to(`doctor:${entry.doctorId._id}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
      req.io.to(`patient:${entry.patientId}`).emit('queue:called', {
        tokenNumber: entry.tokenNumber,
        roomNumber: entry.doctorId.roomNumber,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Patient ${entry.tokenNumber} called for consultation`,
      entry,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Doctor starts consultation
 */
const startConsultation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const entry = await QueueEntry.findById(id).populate('doctorId');

    if (!entry) {
      return res.status(404).json({ success: false, message: 'Queue entry not found' });
    }

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || entry.doctorId._id.toString() !== doctor._id.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden: You can only start consultations for your own queue.' });
      }
    }

    entry.queueStatus = 'in_progress';
    entry.consultationStartedAt = new Date();
    await entry.save();

    await Visit.findByIdAndUpdate(entry.visitId, { status: 'in_consultation' });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CONSULTATION_STARTED',
      targetType: 'QueueEntry',
      targetId: entry._id,
      metadata: { tokenNumber: entry.tokenNumber },
    });

    if (req.io) {
      req.io.to(`doctor:${entry.doctorId._id}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
      req.io.to(`patient:${entry.patientId}`).emit('queue:in_progress', {
        tokenNumber: entry.tokenNumber,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Consultation started for ${entry.tokenNumber}`,
      entry,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Doctor completes consultation
 */
const completeConsultation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const entry = await QueueEntry.findById(id).populate('doctorId');

    if (!entry) {
      return res.status(404).json({ success: false, message: 'Queue entry not found' });
    }

    if (req.user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor || entry.doctorId._id.toString() !== doctor._id.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden: You can only complete your own consultations.' });
      }
    }

    entry.queueStatus = 'completed';
    entry.completedAt = new Date();
    await entry.save();

    await Visit.findByIdAndUpdate(entry.visitId, { status: 'completed' });

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'CONSULTATION_COMPLETED',
      targetType: 'QueueEntry',
      targetId: entry._id,
      metadata: { tokenNumber: entry.tokenNumber },
    });

    if (req.io) {
      req.io.to(`doctor:${entry.doctorId._id}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
      req.io.to(`patient:${entry.patientId}`).emit('queue:completed', {
        tokenNumber: entry.tokenNumber,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Consultation completed for ${entry.tokenNumber}`,
      entry,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Assign or update clinical priority
 * STRICT REQUIREMENT: Only authorized clinical staff (doctor, admin) may assign or update priority!
 */
const updatePriority = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { priorityCategory, priorityReason } = req.body;

    // Strict validation
    if (!['emergency', 'urgent', 'standard'].includes(priorityCategory)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid priority category. Must be emergency, urgent, or standard.',
      });
    }

    if (['emergency', 'urgent'].includes(priorityCategory) && (!priorityReason || priorityReason.trim().length < 5)) {
      return res.status(400).json({
        success: false,
        message: 'A clinical justification/reason (at least 5 characters) is strictly required when assigning Urgent or Emergency priority.',
      });
    }

    const entry = await QueueEntry.findById(id).populate('doctorId');
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Queue entry not found' });
    }

    const oldPriority = entry.priorityCategory;

    entry.priorityCategory = priorityCategory;
    entry.priorityReason = priorityReason || '';
    entry.priorityAssignedBy = req.user._id;
    entry.priorityAssignedAt = new Date();
    await entry.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'PRIORITY_CHANGED',
      targetType: 'QueueEntry',
      targetId: entry._id,
      metadata: {
        tokenNumber: entry.tokenNumber,
        oldPriority,
        newPriority: priorityCategory,
        reason: priorityReason,
      },
    });

    if (req.io) {
      req.io.to(`doctor:${entry.doctorId._id}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
      if (priorityCategory === 'emergency') {
        req.io.to('reception').emit('emergency:alert', {
          tokenNumber: entry.tokenNumber,
          reason: priorityReason,
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Priority updated to ${priorityCategory.toUpperCase()}`,
      entry,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyQueue,
  getDoctorQueue,
  callPatient,
  startConsultation,
  completeConsultation,
  updatePriority,
};
