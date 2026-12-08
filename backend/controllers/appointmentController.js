const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function generateAppointmentNo() {
  const timestamp = Date.now();
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${timestamp}${randomDigits}`;
}

function findAppointmentQuery(idOrNo) {
  if (mongoose.Types.ObjectId.isValid(idOrNo)) {
    return { _id: idOrNo };
  }
  return { appointmentNo: idOrNo };
}

const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot } = req.body;
    const normalizedDate = req.normalizedDate;
    const visitType = req.resolvedVisitType;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: !doctor
          ? 'Selected doctor does not exist'
          : 'Selected doctor is currently unavailable',
      });
    }

    const existingClash = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingClash) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    // Backend-only fee calculation (ignore any fee sent by frontend)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    let appointment;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        appointment = await Appointment.create({
          appointmentNo: generateAppointmentNo(),
          patientId: req.user.id,
          doctorId: doctor._id,
          date: normalizedDate,
          timeSlot,
          visitType,
          fee,
          status: 'booked',
        });
        break;
      } catch (createErr) {
        if (
          createErr.code === 11000 &&
          createErr.keyPattern &&
          createErr.keyPattern.appointmentNo &&
          attempt < 2
        ) {
          continue;
        }
        throw createErr;
      }
    }

    // Emit async reminder event without blocking the HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      count: appointments.length,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id))
      .populate('doctorId', 'name specialization');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (String(appointment.patientId) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Only booked appointments can be cancelled (current status: ${appointment.status})`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findOne(findAppointmentQuery(req.params.id));

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext || expectedNext !== status) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition from '${appointment.status}' to '${status}'. Next allowed status is '${expectedNext}'`
          : `Appointment in '${appointment.status}' status cannot be transitioned further`,
      });
    }

    appointment.status = status;
    await appointment.save();

    return res.status(200).json({
      success: true,
      message: 'Appointment status updated',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
