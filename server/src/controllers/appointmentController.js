const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentService = require('../services/appointmentService');
const { logAuditEvent } = require('../services/auditService');

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, appointmentDate, startTime, notes } = req.body;
    const patientId = req.user._id;

    const appointment = await appointmentService.bookAppointment({
      patientId,
      doctorId,
      appointmentDate,
      startTime,
      notes,
    });

    const populated = await Appointment.findById(appointment._id)
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' },
      })
      .populate('departmentId');

    // Notify connected clients via Socket.IO
    if (req.io) {
      req.io.to(`doctor:${doctorId}`).emit('appointment:created', populated);
      req.io.to('reception').emit('appointment:created', populated);
    }

    return res.status(201).json({
      success: true,
      message: 'Appointment successfully booked!',
      appointment: populated,
    });
  } catch (err) {
    next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const patientId = req.user._id;
    const appointments = await Appointment.find({ patientId })
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' },
      })
      .populate('departmentId')
      .sort({ appointmentDate: -1, startTime: -1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

const getDoctorAppointments = async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor profile not found' });
    }

    const { date } = req.query;
    const filter = { doctorId: doctor._id };
    if (date) {
      filter.appointmentDate = date;
    }

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate('departmentId', 'name code')
      .sort({ appointmentDate: 1, startTime: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

const getTodayAppointments = async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const date = req.query.date || today;

    const filter = { appointmentDate: date };
    if (req.query.departmentId) {
      filter.departmentId = req.query.departmentId;
    }
    if (req.query.doctorId) {
      filter.doctorId = req.query.doctorId;
    }

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate({
        path: 'doctorId',
        populate: { path: 'userId', select: 'name' },
      })
      .populate('departmentId', 'name code')
      .sort({ startTime: 1 });

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Role-based authorization: patient can only cancel their own appointment
    if (
      req.user.role === 'patient' &&
      appointment.patientId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot cancel another patient’s appointment.',
      });
    }

    if (['completed', 'in_progress'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment that is already ${appointment.status}.`,
      });
    }

    appointment.status = 'cancelled';
    appointment.cancellationReason = req.body.reason || 'Cancelled by user';
    appointment.cancelledBy = req.user._id;
    await appointment.save();

    await logAuditEvent({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'APPOINTMENT_CANCELLED',
      targetType: 'Appointment',
      targetId: appointment._id,
      metadata: { reason: appointment.cancellationReason },
    });

    if (req.io) {
      req.io.to(`doctor:${appointment.doctorId}`).emit('appointment:cancelled', { id: appointment._id });
      req.io.to('reception').emit('appointment:cancelled', { id: appointment._id });
    }

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (err) {
    next(err);
  }
};

const checkInAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    // Patient can only check in for themselves; receptionist/admin can check in anyone
    if (
      req.user.role === 'patient' &&
      appointment.patientId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot check in another patient.',
      });
    }

    const result = await appointmentService.checkInAppointment(
      id,
      req.user._id,
      req.user.role
    );

    if (req.io) {
      req.io.to(`doctor:${appointment.doctorId}`).emit('queue:updated');
      req.io.to('reception').emit('queue:updated');
      req.io.to(`patient:${appointment.patientId}`).emit('queue:checked_in', result);
    }

    return res.status(200).json({
      success: true,
      message: 'Patient checked in successfully. Queue token issued.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getDoctorAppointments,
  getTodayAppointments,
  cancelAppointment,
  checkInAppointment,
};
