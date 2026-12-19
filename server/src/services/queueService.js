const QueueEntry = require('../models/QueueEntry');
const Visit = require('../models/Visit');
const Doctor = require('../models/Doctor');
const Department = require('../models/Department');
const User = require('../models/User');
const { logAuditEvent } = require('./auditService');

/**
 * Generate a unique sequential token for the day
 * Format: A-101 (Appointment) or W-201 (Walk-in)
 */
const generateTokenNumber = async (visitType, clinicId = 'main-clinic') => {
  const prefix = visitType === 'appointment' ? 'A' : 'W';
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const countToday = await QueueEntry.countDocuments({
    clinicId,
    createdAt: { $gte: startOfDay },
  });

  const number = (countToday + 1).toString().padStart(3, '0');
  return `${prefix}-${number}`;
};

/**
 * Deterministic sorting algorithm for queue entries
 * Ordering rules:
 * 1. Emergency: immediate escalation banner, top priority
 * 2. Urgent (clinically approved): ranked before standard
 * 3. Standard: fair balance between appointments and walk-ins based on scheduled/arrival time
 */
const sortQueueEntries = (entries) => {
  return entries.sort((a, b) => {
    // 1. Emergency first
    if (a.priorityCategory === 'emergency' && b.priorityCategory !== 'emergency') return -1;
    if (b.priorityCategory === 'emergency' && a.priorityCategory !== 'emergency') return 1;

    // 2. Urgent second
    if (a.priorityCategory === 'urgent' && b.priorityCategory !== 'urgent') return -1;
    if (b.priorityCategory === 'urgent' && a.priorityCategory !== 'urgent') return 1;

    if (a.priorityCategory === 'urgent' && b.priorityCategory === 'urgent') {
      const aTime = a.priorityAssignedAt ? new Date(a.priorityAssignedAt).getTime() : new Date(a.createdAt).getTime();
      const bTime = b.priorityAssignedAt ? new Date(b.priorityAssignedAt).getTime() : new Date(b.createdAt).getTime();
      return aTime - bTime;
    }

    // 3. Standard: Fair FIFO with scheduled consideration
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    return aTime - bTime;
  });
};

/**
 * Calculate dynamic position and wait estimates for a doctor's waiting list
 */
const calculateQueuePositionsAndEstimates = (waitingEntries, doctorAverageMinutes = 15, currentInConsultation = null) => {
  const sorted = sortQueueEntries([...waitingEntries]);

  return sorted.map((entry, index) => {
    const position = index + 1;
    // Estimated wait = (patients ahead) * averageConsultationMinutes + (half consult if doctor currently busy)
    const activeConsultBuffer = currentInConsultation ? Math.round(doctorAverageMinutes / 2) : 0;
    const estimatedWaitMinutes = (position - 1) * doctorAverageMinutes + activeConsultBuffer;

    const entryObj = entry.toObject ? entry.toObject() : entry;
    return {
      ...entryObj,
      queuePosition: position,
      estimatedWaitMinutes,
      estimatedWaitFormatted: estimatedWaitMinutes === 0 ? 'Next in line' : `~${estimatedWaitMinutes} mins`,
    };
  });
};

/**
 * Get comprehensive queue for a doctor
 */
const getDoctorQueueData = async (doctorId) => {
  const doctor = await Doctor.findById(doctorId).populate('userId', 'name email');
  const avgMinutes = doctor ? doctor.averageConsultationMinutes || 15 : 15;

  const allEntries = await QueueEntry.find({
    doctorId,
    queueStatus: { $in: ['waiting', 'called', 'in_progress', 'completed'] },
  })
    .populate('patientId', 'name email phone')
    .populate('departmentId', 'name code floor')
    .populate('priorityAssignedBy', 'name role')
    .populate({
      path: 'visitId',
      select: 'visitType arrivalTime visitDate',
    })
    .sort({ createdAt: 1 });

  const inProgress = allEntries.find((e) => e.queueStatus === 'in_progress') || null;
  const currentlyCalled = allEntries.find((e) => e.queueStatus === 'called') || null;
  const waitingEntries = allEntries.filter((e) => e.queueStatus === 'waiting');
  const completedToday = allEntries.filter((e) => e.queueStatus === 'completed');

  const calculatedWaiting = calculateQueuePositionsAndEstimates(waitingEntries, avgMinutes, inProgress);

  return {
    doctor,
    inProgress,
    currentlyCalled,
    waitingQueue: calculatedWaiting,
    totalWaiting: calculatedWaiting.length,
    completedCount: completedToday.length,
  };
};

/**
 * Get queue status for a specific patient
 */
const getPatientActiveQueue = async (patientId) => {
  const activeEntry = await QueueEntry.findOne({
    patientId,
    queueStatus: { $in: ['waiting', 'called', 'in_progress'] },
  })
    .populate('doctorId')
    .populate('departmentId')
    .populate({
      path: 'doctorId',
      populate: { path: 'userId', select: 'name' },
    })
    .populate('visitId');

  if (!activeEntry) {
    return null;
  }

  // Calculate their position in the specific doctor's waiting queue
  const queueData = await getDoctorQueueData(activeEntry.doctorId._id);
  let position = null;
  let estimatedWaitMinutes = null;

  if (activeEntry.queueStatus === 'waiting') {
    const found = queueData.waitingQueue.find(
      (e) => e._id.toString() === activeEntry._id.toString()
    );
    if (found) {
      position = found.queuePosition;
      estimatedWaitMinutes = found.estimatedWaitMinutes;
    }
  } else if (activeEntry.queueStatus === 'called') {
    position = 0;
    estimatedWaitMinutes = 0;
  } else if (activeEntry.queueStatus === 'in_progress') {
    position = 0;
    estimatedWaitMinutes = 0;
  }

  const result = activeEntry.toObject();
  result.queuePosition = position;
  result.estimatedWaitMinutes = estimatedWaitMinutes;
  result.estimatedWaitFormatted =
    activeEntry.queueStatus === 'in_progress'
      ? 'In Consultation'
      : activeEntry.queueStatus === 'called'
      ? 'Please enter Doctor Room'
      : estimatedWaitMinutes !== null
      ? `~${estimatedWaitMinutes} mins`
      : 'Calculating...';

  return result;
};

module.exports = {
  generateTokenNumber,
  sortQueueEntries,
  calculateQueuePositionsAndEstimates,
  getDoctorQueueData,
  getPatientActiveQueue,
};
