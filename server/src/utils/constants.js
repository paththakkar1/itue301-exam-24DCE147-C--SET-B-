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
 * Valid status transitions for moving a patient through a clinic visit.
 */
export const VALID_STATUS_TRANSITIONS = {
  booked: ['checked-in', 'cancelled'],
  'checked-in': ['in-consultation', 'cancelled'],
  'in-consultation': ['completed'],
  completed: [],
  cancelled: [],
};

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
