import { Router } from 'express';
import crypto from 'node:crypto';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { clinicEvents, getRecentClinicEvents } from '../events/clinicEvents.js';
import {
  ALLOWED_TIME_SLOTS,
  VALID_STATUS_TRANSITIONS,
  VISIT_TYPES,
  calculateFee,
} from '../utils/constants.js';

const router = Router();

function generateAppointmentNo(date) {
  const compactDate = date.replaceAll('-', '');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `MS-${compactDate}-${suffix}`;
}

async function resolveDoctorForUser(user) {
  let doctor = await Doctor.findOne({ userId: user._id }).lean();
  if (!doctor) {
    doctor = await Doctor.findOne({ name: user.name }).lean();
  }
  return doctor;
}

router.post('/', authenticate, authorize('patient', 'admin'), async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType, patientId } = req.body;

    if (!doctorId || !date || !timeSlot || !visitType) {
      return res.status(400).json({
        message: 'doctorId, date, timeSlot, and visitType are required',
      });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'date must be in YYYY-MM-DD format' });
    }
    if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
      return res.status(400).json({
        message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
      });
    }
    if (!VISIT_TYPES.includes(visitType)) {
      return res.status(400).json({
        message: `visitType must be one of: ${VISIT_TYPES.join(', ')}`,
      });
    }

    const doctor = await Doctor.findById(doctorId).lean();
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }
    if (!doctor.isAvailable) {
      return res.status(400).json({ message: 'Selected doctor is currently unavailable' });
    }

    const existingActive = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    }).lean();

    if (existingActive) {
      return res.status(409).json({
        message: `Slot ${timeSlot} on ${date} is already booked for ${doctor.name}`,
      });
    }

    const targetPatientId =
      req.user.role === 'admin' && patientId ? patientId : req.user._id;
    const fee = calculateFee(doctor.consultationFee, visitType);

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(date),
      patientId: targetPatientId,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    clinicEvents.emit('appointment:booked', appointment);

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone')
      .lean();

    return res.status(201).json({ appointment: populated });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        message: 'This doctor and time slot was just booked by another patient',
      });
    }
    return next(err);
  }
});

router.get('/my', authenticate, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user._id })
      .populate('doctorId', 'name specialization consultationFee isAvailable')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    return res.json({ appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/doctor', authenticate, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await resolveDoctorForUser(req.user);
    if (!doctor) {
      return res.status(404).json({
        message: 'No Doctor profile is linked to this account',
      });
    }

    const filter = { doctorId: doctor._id };
    if (req.query.date) {
      filter.date = req.query.date;
    }

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: 1, timeSlot: 1 })
      .lean();

    return res.json({ doctor, appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = req.query.date;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.doctorId) filter.doctorId = req.query.doctorId;

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    return res.json({ appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/events', authenticate, authorize('admin'), (req, res) => {
  return res.json({ events: getRecentClinicEvents() });
});

async function handleStatusTransition(req, res, next, newStatus) {
  try {
    if (!newStatus) {
      return res.status(400).json({ message: 'status is required' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (req.user.role === 'patient') {
      if (String(appointment.patientId) !== String(req.user._id)) {
        return res.status(403).json({ message: 'You can only update your own appointments' });
      }
      if (newStatus !== 'cancelled') {
        return res.status(403).json({ message: 'Patients can only cancel appointments' });
      }
    } else if (req.user.role === 'doctor') {
      const doctor = await resolveDoctorForUser(req.user);
      if (!doctor || String(appointment.doctorId) !== String(doctor._id)) {
        return res.status(403).json({ message: 'You can only update your own patients' });
      }
    }

    const allowedNext = VALID_STATUS_TRANSITIONS[appointment.status] || [];
    if (!allowedNext.includes(newStatus)) {
      return res.status(400).json({
        message: `Cannot transition from '${appointment.status}' to '${newStatus}'`,
      });
    }

    const previousStatus = appointment.status;
    appointment.status = newStatus;
    await appointment.save();

    clinicEvents.emit('appointment:statusChanged', {
      appointment,
      previousStatus,
      newStatus,
    });

    const populated = await Appointment.findById(appointment._id)
      .populate('doctorId', 'name specialization consultationFee')
      .populate('patientId', 'name email phone')
      .lean();

    return res.json({ appointment: populated });
  } catch (err) {
    return next(err);
  }
}

router.patch('/:id/cancel', authenticate, (req, res, next) =>
  handleStatusTransition(req, res, next, 'cancelled')
);

router.patch('/:id/status', authenticate, (req, res, next) =>
  handleStatusTransition(req, res, next, req.body.status)
);

export default router;
