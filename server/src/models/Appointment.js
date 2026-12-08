import mongoose from 'mongoose';
import {
  ALLOWED_TIME_SLOTS,
  APPOINTMENT_STATUSES,
  VISIT_TYPES,
} from '../utils/constants.js';

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      required: true,
      enum: ALLOWED_TIME_SLOTS,
    },
    visitType: {
      type: String,
      enum: VISIT_TYPES,
      default: 'in-person',
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'booked',
    },
  },
  {
    timestamps: true,
    collection: 'Appointment',
  }
);

// Enforce that two non-cancelled appointments cannot share doctor + date + timeSlot
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'cancelled' } },
  }
);

appointmentSchema.index({ patientId: 1, date: -1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema, 'Appointment');
