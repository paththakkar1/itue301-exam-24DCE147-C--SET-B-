import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedInfo, setBookedInfo] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchDoctors() {
      try {
        const res = await fetch(`${API_URL}/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors');
        }
        if (active) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load doctors');
        }
      } finally {
        if (active) {
          setLoadingDoctors(false);
        }
      }
    }
    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render (not stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedInfo(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Unable to book appointment');
      }

      setBookedInfo(data.appointment);
    } catch (err) {
      setError(err.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p className="muted-text">Select a specialist, preferred date, time slot, and visit mode.</p>
      </div>

      <div className="card">
        {loadingDoctors ? (
          <p className="state-message">Loading available doctors...</p>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {error && <div className="alert alert-error">{error}</div>}
            {bookedInfo && (
              <div className="alert alert-success">
                Appointment confirmed! Your Appointment No is{' '}
                <strong>{bookedInfo.appointmentNo}</strong> (Fee: ₹{bookedInfo.fee}).
              </div>
            )}

            <div className="form-group">
              <label>Choose Specialist</label>
              <div className="doctor-select-grid">
                {doctors.map((doc) => {
                  const isSelected = doc._id === doctorId;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      className={`doctor-option-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => setDoctorId(doc._id)}
                    >
                      <div className="doctor-option-top">
                        <div>
                          <div className="doctor-option-name">{doc.name}</div>
                          <div className="doctor-option-spec">{doc.specialization}</div>
                        </div>
                      </div>
                      <div className="doctor-option-footer">
                        <span className="doctor-option-fee">₹{doc.consultationFee}</span>
                        <span className={`avail-pill ${doc.isAvailable ? 'avail-yes' : 'avail-no'}`}>
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="date">Appointment Date</label>
                <input
                  id="date"
                  type="date"
                  min={getTodayDateString()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Time Slot</label>
                <div className="slot-grid">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`slot-btn ${timeSlot === slot ? 'active' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Visit Type</label>
              <div className="radio-group">
                <label className={`radio-option ${visitType === 'in-person' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>In-Person Clinic Visit (100%)</span>
                </label>
                <label className={`radio-option ${visitType === 'video' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>Video Consultation (20% off)</span>
                </label>
              </div>
            </div>

            <div className="fee-summary">
              <div>
                <span className="fee-label">
                  Payable Consultation Fee{selectedDoctor ? ` — ${selectedDoctor.name}` : ''}
                </span>
                <p className="fee-note">
                  {visitType === 'video'
                    ? 'Video consultations are billed at 80% of standard fee.'
                    : 'Standard clinic consultation fee.'}
                </p>
              </div>
              <span className="fee-amount">₹{payableFee}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
