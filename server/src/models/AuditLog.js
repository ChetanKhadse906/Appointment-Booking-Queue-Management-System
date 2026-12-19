const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      required: true,
    },
    action: {
      type: String,
      required: true, // e.g. "PRIORITY_CHANGE", "CONSULTATION_START", "CONSULTATION_COMPLETE", "WALK_IN_REGISTERED", "APPOINTMENT_CANCELLED"
      trim: true,
    },
    targetType: {
      type: String,
      required: true, // e.g. "QueueEntry", "Appointment", "Visit", "Doctor", "User"
      trim: true,
    },
    targetId: {
      type: String,
      required: true,
    },
    clinicId: {
      type: String,
      default: 'main-clinic',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ clinicId: 1, timestamp: -1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
