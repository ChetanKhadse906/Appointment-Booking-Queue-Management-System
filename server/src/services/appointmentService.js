
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Visit = require('../models/Visit');
const QueueEntry = require('../models/QueueEntry');
const { generateTokenNumber } = require('./queueService');
const { logAuditEvent } = require('./auditService');

/**
 * Generate slots for a doctor on a specific date YYYY-MM-DD
 */
const getAvailableSlots = async (doctorId, dateString) => {
  const doctor = await Doctor.findById(doctorId).populate('userId', 'name');
  if (!doctor || !doctor.isActive) {
    throw new Error('Doctor not found or inactive');
  }

  const [year, month, day] = dateString.split('-').map(Number);
  const targetDate = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = targetDate.getUTCDay(); // 0 = Sun, 1 = Mon ...

  const { schedule } = doctor;
  if (!schedule.daysOfWeek.includes(dayOfWeek)) {
    return {
      doctor: {
        id: doctor._id,
        name: doctor.userId.name,
        specialization: doctor.specialization,
      },
      date: dateString,
      isAvailableDay: false,
      message: 'Doctor is not scheduled on this day of the week',
      slots: [],
    };
  }

  // Parse start and end times
  const [startHour, startMin] = schedule.startTime.split(':').map(Number);
  const [endHour, endMin] = schedule.endTime.split(':').map(Number);
  const slotDuration = schedule.slotDurationMinutes || 20;

  const totalStartMinutes = startHour * 60 + startMin;
  const totalEndMinutes = endHour * 60 + endMin;

  const allPossibleSlots = [];
  for (let current = totalStartMinutes; current + slotDuration <= totalEndMinutes; current += slotDuration) {
    const slotStartH = Math.floor(current / 60).toString().padStart(2, '0');
    const slotStartM = (current % 60).toString().padStart(2, '0');
    const slotEndH = Math.floor((current + slotDuration) / 60).toString().padStart(2, '0');
    const slotEndM = ((current + slotDuration) % 60).toString().padStart(2, '0');

    allPossibleSlots.push({
      startTime: `${slotStartH}:${slotStartM}`,
      endTime: `${slotEndH}:${slotEndM}`,
    });
  }

  // Find existing booked appointments on this date
  const bookedAppointments = await Appointment.find({
    doctorId,
    appointmentDate: dateString,
    status: { $ne: 'cancelled' },
  }).select('startTime');

  const bookedStartTimes = new Set(bookedAppointments.map((a) => a.startTime));

  const slots = allPossibleSlots.map((slot) => ({
    ...slot,
    isAvailable: !bookedStartTimes.has(slot.startTime),
  }));

  return {
    doctor: {
      id: doctor._id,
      name: doctor.userId.name,
      specialization: doctor.specialization,
      roomNumber: doctor.roomNumber,
      consultationFee: doctor.consultationFee,
    },
    date: dateString,
    isAvailableDay: true,
    totalSlots: slots.length,
    availableSlotsCount: slots.filter((s) => s.isAvailable).length,
    slots,
  };
};

/**
 * Generate unique human-readable booking reference
 */
const generateBookingReference = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `CF-${dateStr}-${randomSuffix}`;
};

/**
 * Book an appointment with concurrency conflict check
 */
const bookAppointment = async ({
  patientId,
  doctorId,
  appointmentDate,
  startTime,
  notes = '',
}) => {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) {
    throw new Error('Selected doctor is currently not available for bookings');
  }

  const slotDuration = doctor.schedule.slotDurationMinutes || 20;
  const [sh, sm] = startTime.split(':').map(Number);
  const totalMin = sh * 60 + sm + slotDuration;
  const eh = Math.floor(totalMin / 60).toString().padStart(2, '0');
  const em = (totalMin % 60).toString().padStart(2, '0');
  const endTime = `${eh}:${em}`;

  // Server-side availability pre-check
  const existingBooking = await Appointment.findOne({
    doctorId,
    appointmentDate,
    startTime,
    status: { $ne: 'cancelled' },
  });

  if (existingBooking) {
    const conflictError = new Error('This appointment slot is no longer available. Please select another time.');
    conflictError.statusCode = 409;
    throw conflictError;
  }

  const bookingReference = generateBookingReference();

  try {
    const appointment = await Appointment.create({
      patientId,
      doctorId,
      departmentId: doctor.departmentId,
      clinicId: doctor.clinicId,
      appointmentDate,
      startTime,
      endTime,
      bookingReference,
      status: 'confirmed',
      notes,
    });

    await logAuditEvent({
      actorId: patientId,
      actorRole: 'patient',
      action: 'APPOINTMENT_BOOKED',
      targetType: 'Appointment',
      targetId: appointment._id,
      metadata: { bookingReference, appointmentDate, startTime, doctorId },
    });

    return appointment;
  } catch (err) {
    if (err.code === 11000) {
      const conflictError = new Error('Slot collision: another patient just booked this exact slot.');
      conflictError.statusCode = 409;
      throw conflictError;
    }
    throw err;
  }
};

/**
 * Check-in an appointment patient upon arrival, creating visit and queue entry
 */
const checkInAppointment = async (appointmentId, checkedInByUserId, userRole) => {
  const appointment = await Appointment.findById(appointmentId)
    .populate('patientId', 'name email phone')
    .populate('doctorId');

  if (!appointment) {
    throw new Error('Appointment not found');
  }

  if (appointment.status === 'cancelled') {
    throw new Error('Cannot check in a cancelled appointment');
  }

  if (appointment.status === 'checked_in' || appointment.status === 'completed') {
    throw new Error(`Appointment has already been ${appointment.status}`);
  }

  // Prevent duplicate visit/queue entry if check-in was already clicked
  const existingVisit = await Visit.findOne({ appointmentId: appointment._id });
  if (existingVisit) {
    const existingQueue = await QueueEntry.findOne({ visitId: existingVisit._id });
    return { visit: existingVisit, queueEntry: existingQueue };
  }

  // Create Visit
  const visit = await Visit.create({
    patientId: appointment.patientId._id,
    doctorId: appointment.doctorId._id,
    departmentId: appointment.departmentId,
    clinicId: appointment.clinicId,
    visitType: 'appointment',
    appointmentId: appointment._id,
    visitDate: appointment.appointmentDate,
    arrivalTime: new Date(),
    status: 'waiting',
    createdBy: checkedInByUserId,
  });

  // Generate Queue Token
  const tokenNumber = await generateTokenNumber('appointment', appointment.clinicId);

  // Create QueueEntry
  const queueEntry = await QueueEntry.create({
    visitId: visit._id,
    patientId: appointment.patientId._id,
    doctorId: appointment.doctorId._id,
    departmentId: appointment.departmentId,
    clinicId: appointment.clinicId,
    tokenNumber,
    priorityCategory: 'standard',
    queueStatus: 'waiting',
  });

  // Update Appointment status
  appointment.status = 'checked_in';
  appointment.checkInTime = new Date();
  await appointment.save();

  await logAuditEvent({
    actorId: checkedInByUserId,
    actorRole: userRole,
    action: 'APPOINTMENT_CHECKED_IN',
    targetType: 'Appointment',
    targetId: appointment._id,
    metadata: { tokenNumber, queueEntryId: queueEntry._id },
  });

  return { appointment, visit, queueEntry };
};

module.exports = {
  getAvailableSlots,
  bookAppointment,
  checkInAppointment,
};
