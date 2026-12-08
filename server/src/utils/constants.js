export const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

export const USER_ROLES = ['patient', 'doctor', 'admin'];

export const VISIT_TYPES = ['in-person', 'video'];

export const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

/**
 * Forward-only visit progression for doctors.
 */
export const FORWARD_STATUS_TRANSITIONS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Normalize YYYY-MM-DD string or Date to midnight UTC Date.
 * @param {string | Date} dateInput
 * @returns {Date}
 */
export function toMidnightUTC(dateInput) {
  const isoDay =
    dateInput instanceof Date
      ? dateInput.toISOString().slice(0, 10)
      : String(dateInput).slice(0, 10);
  return new Date(`${isoDay}T00:00:00.000Z`);
}

/**
 * Calculate appointment fee based on doctor's consultationFee and visitType.
 * Video visits are 80% of consultationFee, rounded to the nearest rupee.
 * @param {number} consultationFee
 * @param {'in-person' | 'video'} visitType
 * @returns {number}
 */
export function calculateFee(consultationFee, visitType) {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return Math.round(consultationFee);
}
