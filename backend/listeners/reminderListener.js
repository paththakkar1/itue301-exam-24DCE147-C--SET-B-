const appointmentEvents = require('../events/appointmentEvents');

const registerReminderListener = () => {
  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const startTimestamp = new Date().toISOString();
      console.log(
        `[REMINDER] start | ${startTimestamp} | Sending SMS for ${appointmentNo} with ${doctorName} on ${date} at ${timeSlot}`
      );

      setTimeout(() => {
        try {
          const doneTimestamp = new Date().toISOString();
          console.log(
            `[REMINDER] done  | ${doneTimestamp} | SMS reminder sent for ${appointmentNo}`
          );
        } catch (innerErr) {
          console.error('[REMINDER] error in async callback:', innerErr.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[REMINDER] listener error:', err.message);
    }
  });
};

module.exports = registerReminderListener;
