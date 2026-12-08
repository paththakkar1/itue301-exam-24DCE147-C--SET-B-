import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Doctor } from '../models/Doctor.js';
import { authenticate } from '../middleware/auth.js';
import { clinicEvents } from '../events/clinicEvents.js';
import { USER_ROLES } from '../utils/constants.js';

const router = Router();

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'medislot_dev_secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      role = 'patient',
      specialization,
      consultationFee,
      isAvailable = true,
    } = req.body;
    if (!name || !email || !password || !phone) {
      return res.status(400).json({ message: 'name, email, password, and phone are required' });
    }
    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({ message: `role must be one of: ${USER_ROLES.join(', ')}` });
    }
    if (role === 'doctor' && (!specialization || consultationFee === undefined || consultationFee === '')) {
      return res.status(400).json({
        message: 'specialization and consultationFee are required when registering as a doctor',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const user = await User.create({ name, email, password, phone, role });
    let doctorProfile = null;
    if (role === 'doctor') {
      doctorProfile = await Doctor.create({
        name,
        specialization: specialization.trim(),
        consultationFee: Number(consultationFee),
        isAvailable: Boolean(isAvailable),
        userId: user._id,
      });
      clinicEvents.emit('doctor:updated', doctorProfile);
    }

    const token = signToken(user);

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
      doctorProfile,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    let doctorProfile = null;
    if (user.role === 'doctor') {
      doctorProfile = await Doctor.findOne({ userId: user._id }).lean();
    }

    const token = signToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      doctorProfile,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    let doctorProfile = null;
    if (req.user.role === 'doctor') {
      doctorProfile = await Doctor.findOne({ userId: req.user._id }).lean();
    }
    return res.json({
      user: sanitizeUser(req.user),
      doctorProfile,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
