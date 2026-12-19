const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: true,
    },
    clinicId: {
      type: String,
      default: 'main-clinic',
    },
    appointmentDate: {
      type: String, // Stored consistently as YYYY-MM-DD
      required: true,
    },
    startTime: {
      type: String, // HH:mm format, e.g. "09:30"
      required: true,
    },
    endTime: {
      type: String, // HH:mm format, e.g. "09:50"
      required: true,
    },
    bookingReference: {
      type: String,
      unique: true,
      required: true,
    },
    status: {
      type: String,
      enum: ['booked', 'confirmed', 'checked_in', 'in_progress', 'completed', 'cancelled', 'no_show'],
      default: 'confirmed',
    },
    checkInTime: {
      type: Date,
    },
    cancellationReason: {
      type: String,
      default: '',
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      default: '',
    },
    priorityCategory: {
      type: String,
      enum: ['standard', 'urgent', 'emergency'],
      default: 'standard',
    },
    priorityReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to prevent double bookings for the same doctor, date and start time unless cancelled
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'cancelled' } },
  }
);

appointmentSchema.index({ patientId: 1, appointmentDate: 1 });
appointmentSchema.index({ clinicId: 1, appointmentDate: 1, status: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
