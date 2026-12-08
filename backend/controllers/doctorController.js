const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const cache = require('../utils/cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        count: cachedDoctors.length,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      count: doctors.length,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
};

const updateDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isAvailable } = req.body;

    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be a boolean',
      });
    }

    if (mongoose.Types.ObjectId.isValid(id)) {
      const authUser = await User.findById(req.user.id).select('doctorId name');
      const ownDoctorId = authUser?.doctorId ? String(authUser.doctorId) : null;
      if (ownDoctorId && ownDoctorId !== String(id)) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update your own doctor profile',
        });
      }
    }

    const doctor = await Doctor.findByIdAndUpdate(
      id,
      { isAvailable },
      { new: true, runValidators: true }
    );

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    cache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Doctor availability updated',
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDoctors, updateDoctorAvailability };
