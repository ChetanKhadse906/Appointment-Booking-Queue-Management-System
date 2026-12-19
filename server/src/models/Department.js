const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
      unique: true,
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      uppercase: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      default: '',
    },
    clinicId: {
      type: String,
      default: 'main-clinic',
    },
    floor: {
      type: String,
      default: '1st Floor',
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

departmentSchema.index({ clinicId: 1, isActive: 1 });

module.exports = mongoose.model('Department', departmentSchema);
