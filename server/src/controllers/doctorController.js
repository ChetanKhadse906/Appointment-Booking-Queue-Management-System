const Doctor = require('../models/Doctor');
const { getAvailableSlots } = require('../services/appointmentService');

const getAllDoctors = async (req, res, next) => {
  try {
    const { departmentId } = req.query;
    const filter = { isActive: true };
    if (departmentId) {
      filter.departmentId = departmentId;
    }

    const doctors = await Doctor.find(filter)
      .populate('userId', 'name email phone')
      .populate('departmentId', 'name code floor')
      .sort({ 'userId.name': 1 });

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (err) {
    next(err);
  }
};

const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id)
      .populate('userId', 'name email phone')
      .populate('departmentId', 'name code floor');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    next(err);
  }
};

const getDoctorSlots = async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Query parameter "date" (YYYY-MM-DD) is required',
      });
    }

    const slotData = await getAvailableSlots(req.params.id, date);
    return res.status(200).json({
      success: true,
      ...slotData,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  getDoctorSlots,
};
