import mongoose from 'mongoose';
import { ALLOWED_TIME_SLOTS, VISIT_TYPES } from '../utils/constants.js';

/**
 * Validate POST /appointments body before any database call.
 */
export function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId ObjectId is required',
    });
  }

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({
      success: false,
      message: 'date must be a valid date in YYYY-MM-DD format',
    });
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return res.status(400).json({
      success: false,
      message: 'date is not a valid calendar date',
    });
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  if (date < todayISO) {
    return res.status(400).json({
      success: false,
      message: 'date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (!visitType || !VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${VISIT_TYPES.join(', ')}`,
    });
  }

  return next();
}
