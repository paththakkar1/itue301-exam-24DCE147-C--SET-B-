import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiFetch('/doctors')
      .then(({ data }) => {
        const available = (data.doctors || []).filter((doc) => doc.isAvailable);
        setDoctors(available);
        if (available.length > 0) {
          setDoctorId(available[0]._id);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoadingDoctors(false));
  }, []);

  // Derive payable fee during render (not stored in separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!doctorId) {
      setError('Please select a doctor');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });
      setSuccess(
        `Appointment ${data.appointment.appointmentNo} booked! Payable fee: ₹${data.appointment.fee}`
      );
      setTimeout(() => navigate('/my-appointments'), 900);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 520 }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Book Appointment</h1>
        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {loadingDoctors ? (
          <p className="muted">Loading doctors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="book-doctor">Doctor</label>
              <select
                id="book-doctor"
                className="select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                <option value="">-- Select Doctor --</option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} ({doc.specialization}) — ₹{doc.consultationFee}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="book-date">Date</label>
              <input
                id="book-date"
                type="date"
                className="input"
                min={getTodayISO()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="book-slot">Time Slot</label>
              <select
                id="book-slot"
                className="select"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {ALLOWED_TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="book-visit-type">Visit Type</label>
              <select
                id="book-visit-type"
                className="select"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person</option>
                <option value="video">Video (20% off)</option>
              </select>
            </div>

            <div
              className="row"
              style={{
                justifyContent: 'space-between',
                marginTop: 18,
                paddingTop: 12,
                borderTop: '1px solid var(--border)',
              }}
            >
              <strong>
                Payable fee: ₹{payableFee !== null ? payableFee : '__'}
              </strong>
              <button
                type="submit"
                className="btn"
                disabled={submitting || !doctorId}
              >
                {submitting ? 'Booking...' : 'Book Appointment'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
