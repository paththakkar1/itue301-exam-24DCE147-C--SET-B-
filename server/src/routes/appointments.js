import { Router } from 'express';
import crypto from 'node:crypto';
import { Appointment } from '../models/Appointment.js';
import { Doctor } from '../models/Doctor.js';
import { User } from '../models/User.js';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { validateAppointment } from '../middleware/validateAppointment.js';
import { clinicEvents, getRecentClinicEvents } from '../events/clinicEvents.js';
import appointmentEvents from '../events/appointmentEvents.js';
import {
  FORWARD_STATUS_TRANSITIONS,
  calculateFee,
  toMidnightUTC,
} from '../utils/constants.js';

const router = Router();

function generateAppointmentNo() {
  const randomDigits = crypto.randomInt(1000, 9999);
  return `MS${Date.now()}${randomDigits}`;
}

async function resolveDoctorForUser(userId) {
  let doctor = await Doctor.findOne({ userId }).lean();
  if (!doctor) {
    const user = await User.findById(userId).select('name').lean();
    if (user) {
      doctor = await Doctor.findOne({ name: user.name }).lean();
    }
  }
  return doctor;
}

router.post(
  '/',
  authGuard,
  authorize('patient', 'admin'),
  validateAppointment,
  async (req, res, next) => {
    try {
      const { doctorId, date, timeSlot, visitType, patientId } = req.body;
      const appointmentDate = toMidnightUTC(date);

      const doctor = await Doctor.findById(doctorId).lean();
      if (!doctor || !doctor.isAvailable) {
        return res.status(400).json({
          success: false,
          message: !doctor
            ? 'Selected doctor does not exist'
            : 'Selected doctor is currently unavailable',
        });
      }

      const existingActive = await Appointment.findOne({
        doctorId,
        date: appointmentDate,
        timeSlot,
        status: { $ne: 'cancelled' },
      }).lean();

      if (existingActive) {
        return res.status(409).json({
          success: false,
          message: `Slot ${timeSlot} on ${date} is already booked for ${doctor.name}`,
        });
      }

      const targetPatientId =
        req.user.role === 'admin' && patientId ? patientId : req.user.id;
      const fee = calculateFee(doctor.consultationFee, visitType);

      const appointment = await Appointment.create({
        appointmentNo: generateAppointmentNo(),
        patientId: targetPatientId,
        doctorId,
        date: appointmentDate,
        timeSlot,
        visitType,
        fee,
        status: 'booked',
      });

      clinicEvents.emit('appointment:booked', appointment);
      setImmediate(() => {
        appointmentEvents.emit('appointment-booked', {
          appointmentNo: appointment.appointmentNo,
          doctorName: doctor.name,
          date,
          timeSlot,
        });
      });

      const populated = await Appointment.findById(appointment._id)
        .populate('doctorId', 'name specialization')
        .populate('patientId', 'name email phone')
        .lean();

      return res.status(201).json({ appointment: populated });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/my', authGuard, authorize('patient'), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    return res.json({ appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/doctor', authGuard, authorize('doctor'), async (req, res, next) => {
  try {
    const doctor = await resolveDoctorForUser(req.user.id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'No Doctor profile is linked to this account',
      });
    }

    const filter = { doctorId: doctor._id };
    if (req.query.date) {
      filter.date = toMidnightUTC(req.query.date);
    }

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization')
      .sort({ date: 1, timeSlot: 1 })
      .lean();

    return res.json({ doctor, appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/', authGuard, authorize('admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = toMidnightUTC(req.query.date);
    if (req.query.status) filter.status = req.query.status;
    if (req.query.doctorId) filter.doctorId = req.query.doctorId;

    const appointments = await Appointment.find(filter)
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    return res.json({ appointments });
  } catch (err) {
    return next(err);
  }
});

router.get('/events', authGuard, authorize('admin'), (req, res) => {
  return res.json({ events: getRecentClinicEvents() });
});

async function commitStatusChange(appointment, newStatus) {
  const previousStatus = appointment.status;
  appointment.status = newStatus;
  await appointment.save();

  clinicEvents.emit('appointment:statusChanged', {
    appointment,
    previousStatus,
    newStatus,
  });

  return Appointment.findById(appointment._id)
    .populate('doctorId', 'name specialization')
    .populate('patientId', 'name email phone')
    .lean();
}

router.patch('/:id/cancel', authGuard, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (String(appointment.patientId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: only the appointment owner can cancel',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel appointment in '${appointment.status}' status; only 'booked' appointments can be cancelled`,
      });
    }

    const populated = await commitStatusChange(appointment, 'cancelled');
    return res.json({ appointment: populated });
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor', 'admin'),
  async (req, res, next) => {
    try {
      const { status: newStatus } = req.body;
      if (!newStatus) {
        return res.status(400).json({
          success: false,
          message: 'status is required',
        });
      }

      const appointment = await Appointment.findById(req.params.id);
      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found',
        });
      }

      if (req.user.role === 'doctor') {
        const doctor = await resolveDoctorForUser(req.user.id);
        if (!doctor || String(appointment.doctorId) !== String(doctor._id)) {
          return res.status(403).json({
            success: false,
            message: 'You can only update your own patients',
          });
        }
      }

      const expectedNext = FORWARD_STATUS_TRANSITIONS[appointment.status];
      if (!expectedNext || expectedNext !== newStatus) {
        return res.status(400).json({
          success: false,
          message: `Invalid status transition from '${appointment.status}' to '${newStatus}'`,
        });
      }

      const populated = await commitStatusChange(appointment, newStatus);
      return res.json({ appointment: populated });
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
