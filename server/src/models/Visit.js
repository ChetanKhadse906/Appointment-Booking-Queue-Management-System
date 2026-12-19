const mongoose = require('mongoose');

const visitSchema = new mongoose.Schema(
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
    visitType: {
      type: String,
      enum: ['appointment', 'walk_in'],
      required: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    visitDate: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    arrivalTime: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['registered', 'waiting', 'called', 'in_consultation', 'completed', 'cancelled'],
      default: 'waiting',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

visitSchema.index({ patientId: 1, visitDate: 1, status: 1 });
visitSchema.index({ clinicId: 1, visitDate: 1, doctorId: 1 });
visitSchema.index({ appointmentId: 1 });

module.exports = mongoose.model('Visit', visitSchema);
