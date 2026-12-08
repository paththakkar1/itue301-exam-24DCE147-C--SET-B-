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
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    timeSlot: {
      type: String,
      required: true,
      enum: ALLOWED_TIME_SLOTS,
    },
    visitType: {
      type: String,
      required: true,
      enum: VISIT_TYPES,
    },
    fee: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      required: true,
      enum: APPOINTMENT_STATUSES,
      default: 'booked',
    },
  },
  {
    timestamps: true,
    collection: 'Appointment',
  }
);

// Enforce at the database level that two active appointments cannot share doctor + date + timeSlot
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $ne: 'cancelled' } },
  }
);

appointmentSchema.index({ patientId: 1, date: -1 });
appointmentSchema.index({ doctorId: 1, date: 1, status: 1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema, 'Appointment');
