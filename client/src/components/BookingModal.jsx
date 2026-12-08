import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookingModal({ doctor, onClose, onBooked }) {
  const [date, setDate] = useState(getTodayISO());
  const [visitType, setVisitType] = useState('in-person');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const computedFee =
    visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;

  useEffect(() => {
    let active = true;
    setLoadingSlots(true);
    setError('');
    setSelectedSlot('');

    apiFetch(`/doctors/${doctor._id}/slots?date=${date}`)
      .then(({ data }) => {
        if (active) setSlots(data.slots || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [doctor._id, date]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!selectedSlot) {
      setError('Please select an available time slot');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { data } = await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({
          doctorId: doctor._id,
          date,
          timeSlot: selectedSlot,
          visitType,
        }),
      });
      onBooked(data.appointment);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="page-header" style={{ marginBottom: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>{doctor.name}</h2>
            <span className="muted">{doctor.specialization}</span>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="booking-date">Appointment Date</label>
            <input
              id="booking-date"
              type="date"
              className="input"
              value={date}
              min={getTodayISO()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="visit-type">Visit Type</label>
            <select
              id="visit-type"
              className="select"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option value="in-person">
                In-Person (₹{doctor.consultationFee})
              </option>
              <option value="video">
                Video Consultation — 20% off (₹{Math.round(doctor.consultationFee * 0.8)})
              </option>
            </select>
          </div>

          <div className="field">
            <label>Select Time Slot</label>
            {loadingSlots ? (
              <p className="muted">Loading slots...</p>
            ) : (
              <div className="slot-grid">
                {slots.map((slot) => (
                  <button
                    key={slot.timeSlot}
                    type="button"
                    disabled={!slot.available}
                    className={`slot-btn ${
                      selectedSlot === slot.timeSlot ? 'selected' : ''
                    }`}
                    onClick={() => setSelectedSlot(slot.timeSlot)}
                  >
                    {slot.timeSlot}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="row"
            style={{ justifyContent: 'space-between', marginTop: 18 }}
          >
            <strong>Total Fee: ₹{computedFee}</strong>
            <button
              type="submit"
              className="btn"
              disabled={submitting || !selectedSlot}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
