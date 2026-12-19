const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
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
    specialization: {
      type: String,
      required: true,
      trim: true,
    },
    qualifications: {
      type: String,
      default: 'MBBS, MD',
      trim: true,
    },
    experienceYears: {
      type: Number,
      default: 5,
      min: 0,
    },
    consultationFee: {
      type: Number,
      default: 50,
      min: 0,
    },
    roomNumber: {
      type: String,
      default: 'Room 101',
    },
    schedule: {
      daysOfWeek: {
        type: [Number], // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
        default: [1, 2, 3, 4, 5], // Monday - Friday
      },
      startTime: {
        type: String,
        default: '09:00', // HH:mm
      },
      endTime: {
        type: String,
        default: '17:00', // HH:mm
      },
      slotDurationMinutes: {
        type: Number,
        default: 20,
        min: 10,
        max: 60,
      },
      maxDailyPatients: {
        type: Number,
        default: 30,
      },
    },
    averageConsultationMinutes: {
      type: Number,
      default: 15,
      min: 5,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

doctorSchema.index({ departmentId: 1, isActive: 1 });
doctorSchema.index({ clinicId: 1, isActive: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
