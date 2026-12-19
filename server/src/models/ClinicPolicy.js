const mongoose = require('mongoose');

const clinicPolicySchema = new mongoose.Schema(
  {
    clinicId: {
      type: String,
      default: 'main-clinic',
      unique: true,
    },
    clinicName: {
      type: String,
      default: 'CareFlow Medical Center',
    },
    defaultSlotDurationMinutes: {
      type: Number,
      default: 20,
    },
    emergencyInstructions: {
      type: String,
      default: 'For severe chest pain, heavy bleeding, difficulty breathing, or trauma, alert clinical nursing staff immediately or call emergency services (911/112). Normal queue procedures are bypassed.',
    },
    longWaitThresholdMinutes: {
      type: Number,
      default: 45,
    },
    urgentWeightBonus: {
      type: Number,
      default: 100, // Used by queue service sorting
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('ClinicPolicy', clinicPolicySchema);
