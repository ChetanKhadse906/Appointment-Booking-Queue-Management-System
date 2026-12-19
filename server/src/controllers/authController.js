const bcrypt = require('bcryptjs');
const User = require('../models/User');
const PatientProfile = require('../models/PatientProfile');
const Doctor = require('../models/Doctor');
const { generateToken, getCookieOptions } = require('../config/jwt');
const { logAuditEvent } = require('../services/auditService');

/**
 * Register a new patient
 * Public registration ONLY creates 'patient' accounts
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, dob, gender, bloodGroup, emergencyContact, address } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists. Please log in.',
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Strictly enforce role as 'patient' for public registrations
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone: phone || '',
      passwordHash,
      role: 'patient',
      accountStatus: 'active',
      clinicId: 'main-clinic',
    });

    // Create associated PatientProfile
    await PatientProfile.create({
      userId: user._id,
      dob: dob ? new Date(dob) : undefined,
      gender: gender || 'prefer_not_to_say',
      bloodGroup: bloodGroup || 'Unknown',
      emergencyContact: emergencyContact || {},
      address: address || '',
    });

    const token = generateToken({ id: user._id, role: user.role });
    res.cookie('token', token, getCookieOptions());

    await logAuditEvent({
      actorId: user._id,
      actorRole: 'patient',
      action: 'PATIENT_REGISTERED',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
    });

    return res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        clinicId: user.clinicId,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Login user
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password combination.',
      });
    }

    if (user.accountStatus === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This account has been suspended. Please contact clinic administration.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password combination.',
      });
    }

    const token = generateToken({ id: user._id, role: user.role });
    res.cookie('token', token, getCookieOptions());

    // Fetch doctor info if doctor
    let extraData = {};
    if (user.role === 'doctor') {
      const doctorProfile = await Doctor.findOne({ userId: user._id }).populate('departmentId');
      if (doctorProfile) {
        extraData.doctorId = doctorProfile._id;
        extraData.department = doctorProfile.departmentId;
        extraData.roomNumber = doctorProfile.roomNumber;
      }
    }

    await logAuditEvent({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      targetType: 'User',
      targetId: user._id,
      metadata: { role: user.role },
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        clinicId: user.clinicId,
        ...extraData,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Logout user
 */
const logout = async (req, res) => {
  res.clearCookie('token', getCookieOptions());
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

/**
 * Get current authenticated user profile
 */
const getMe = async (req, res, next) => {
  try {
    const user = req.user;
    let profileData = {};

    if (user.role === 'patient') {
      const profile = await PatientProfile.findOne({ userId: user._id });
      profileData.patientProfile = profile;
    } else if (user.role === 'doctor') {
      const doctor = await Doctor.findOne({ userId: user._id }).populate('departmentId');
      profileData.doctorProfile = doctor;
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        clinicId: user.clinicId,
        ...profileData,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Update permitted profile details
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const { name, phone, dob, gender, bloodGroup, emergencyContact, address } = req.body;

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    await user.save();

    if (user.role === 'patient') {
      let profile = await PatientProfile.findOne({ userId: user._id });
      if (!profile) {
        profile = new PatientProfile({ userId: user._id });
      }
      if (dob) profile.dob = new Date(dob);
      if (gender) profile.gender = gender;
      if (bloodGroup) profile.bloodGroup = bloodGroup;
      if (emergencyContact) profile.emergencyContact = emergencyContact;
      if (address !== undefined) profile.address = address;
      await profile.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
};
