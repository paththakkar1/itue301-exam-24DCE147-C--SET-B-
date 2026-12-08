import { Router } from 'express';
import { Doctor } from '../models/Doctor.js';
import { Appointment } from '../models/Appointment.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { CACHE_KEYS, clinicCache } from '../config/cache.js';
import { clinicEvents } from '../events/clinicEvents.js';
import { ALLOWED_TIME_SLOTS, toMidnightUTC } from '../utils/constants.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const availableOnly = req.query.availableOnly === 'true';
    const specialization = req.query.specialization?.trim().toLowerCase();
    const cacheKey = availableOnly ? CACHE_KEYS.DOCTORS_AVAILABLE : CACHE_KEYS.DOCTORS_ALL;

    let doctors = clinicCache.get(cacheKey);
    let cacheStatus = 'HIT';

    if (!doctors) {
      cacheStatus = 'MISS';
      const filter = availableOnly ? { isAvailable: true } : {};
      doctors = await Doctor.find(filter).sort({ name: 1 }).lean();
      clinicCache.set(cacheKey, doctors);
    }

    const filtered = specialization
      ? doctors.filter((doc) => doc.specialization.toLowerCase().includes(specialization))
      : doctors;

    res.set('X-Cache', cacheStatus);
    return res.json({
      doctors: filtered,
      cached: cacheStatus === 'HIT',
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/slots', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Valid date query param (YYYY-MM-DD) is required' });
    }

    const doctor = await Doctor.findById(id).lean();
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const cacheKey = CACHE_KEYS.DOCTOR_SLOTS(id, date);
    let slots = clinicCache.get(cacheKey);
    let cacheStatus = 'HIT';

    if (!slots) {
      cacheStatus = 'MISS';
      const activeAppointments = await Appointment.find({
        doctorId: id,
        date: toMidnightUTC(date),
        status: { $ne: 'cancelled' },
      })
        .select('timeSlot')
        .lean();

      const bookedSet = new Set(activeAppointments.map((appt) => appt.timeSlot));
      slots = ALLOWED_TIME_SLOTS.map((timeSlot) => ({
        timeSlot,
        available: doctor.isAvailable && !bookedSet.has(timeSlot),
      }));

      clinicCache.set(cacheKey, slots);
    }

    res.set('X-Cache', cacheStatus);
    return res.json({
      doctorId: id,
      date,
      isDoctorAvailable: doctor.isAvailable,
      slots,
      cached: cacheStatus === 'HIT',
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const { name, specialization, consultationFee, isAvailable = true, userId = null } = req.body;
    if (!name || !specialization || consultationFee === undefined) {
      return res.status(400).json({
        message: 'name, specialization, and consultationFee are required',
      });
    }

    const doctor = await Doctor.create({
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: Boolean(isAvailable),
      userId: userId || null,
    });

    clinicEvents.emit('doctor:updated', doctor);
    return res.status(201).json({ doctor });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', authGuard, authorize('doctor', 'admin'), async (req, res, next) => {
  try {
    const allowedFields = ['name', 'specialization', 'consultationFee', 'isAvailable', 'userId'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    clinicEvents.emit('doctor:updated', doctor);
    return res.json({ doctor });
  } catch (err) {
    return next(err);
  }
});

export default router;
