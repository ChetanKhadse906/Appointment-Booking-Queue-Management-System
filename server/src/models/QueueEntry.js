const mongoose = require('mongoose');

const queueEntrySchema = new mongoose.Schema(
  {
    visitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Visit',
      required: true,
      unique: true,
    },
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
    tokenNumber: {
      type: String,
      required: true,
    },
    priorityCategory: {
      type: String,
      enum: ['emergency', 'urgent', 'standard'],
      default: 'standard',
      required: true,
    },
    priorityReason: {
      type: String,
      default: '',
    },
    priorityAssignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    priorityAssignedAt: {
      type: Date,
      default: null,
    },
    queueStatus: {
      type: String,
      enum: ['waiting', 'called', 'in_progress', 'completed', 'cancelled', 'no_show'],
      default: 'waiting',
      required: true,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    consultationStartedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

queueEntrySchema.index({ doctorId: 1, queueStatus: 1, priorityCategory: 1, createdAt: 1 });
queueEntrySchema.index({ departmentId: 1, queueStatus: 1 });
queueEntrySchema.index({ patientId: 1, queueStatus: 1 });
queueEntrySchema.index({ clinicId: 1, queueStatus: 1 });

module.exports = mongoose.model('QueueEntry', queueEntrySchema);
