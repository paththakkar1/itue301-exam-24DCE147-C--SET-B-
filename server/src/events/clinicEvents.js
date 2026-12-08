import { EventEmitter } from 'node:events';
import { invalidateDoctorListCache, invalidateSlotCache } from '../config/cache.js';

class ClinicEventEmitter extends EventEmitter {}

export const clinicEvents = new ClinicEventEmitter();

const MAX_RECENT_EVENTS = 50;
const recentEvents = [];

function recordEvent(type, payload) {
  recentEvents.unshift({
    type,
    payload,
    timestamp: new Date().toISOString(),
  });
  if (recentEvents.length > MAX_RECENT_EVENTS) {
    recentEvents.length = MAX_RECENT_EVENTS;
  }
}

export function getRecentClinicEvents() {
  return recentEvents;
}

clinicEvents.on('appointment:booked', (appointment) => {
  invalidateSlotCache(appointment.doctorId, appointment.date);
  setImmediate(() => {
    recordEvent('appointment:booked', {
      appointmentNo: appointment.appointmentNo,
      doctorId: String(appointment.doctorId),
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      visitType: appointment.visitType,
      fee: appointment.fee,
    });
    console.log(
      `[Event] Booked ${appointment.appointmentNo} (${appointment.date} ${appointment.timeSlot}, ₹${appointment.fee})`
    );
  });
});

clinicEvents.on('appointment:statusChanged', ({ appointment, previousStatus, newStatus }) => {
  if (newStatus === 'cancelled') {
    invalidateSlotCache(appointment.doctorId, appointment.date);
  }
  setImmediate(() => {
    recordEvent('appointment:statusChanged', {
      appointmentNo: appointment.appointmentNo,
      previousStatus,
      newStatus,
    });
    console.log(
      `[Event] ${appointment.appointmentNo}: ${previousStatus} -> ${newStatus}`
    );
  });
});

clinicEvents.on('doctor:updated', (doctor) => {
  invalidateDoctorListCache();
  setImmediate(() => {
    recordEvent('doctor:updated', {
      doctorId: String(doctor._id),
      name: doctor.name,
      isAvailable: doctor.isAvailable,
    });
    console.log(
      `[Event] Doctor updated: ${doctor.name} (available: ${doctor.isAvailable})`
    );
  });
});
