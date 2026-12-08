import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';

export default function DoctorsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [cacheStatus, setCacheStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState('');

  async function loadDoctors() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (availableOnly) params.set('availableOnly', 'true');
      if (search.trim()) params.set('specialization', search.trim());
      const query = params.toString() ? `?${params.toString()}` : '';

      const { data, cacheHeader } = await apiFetch(`/doctors${query}`);
      setDoctors(data.doctors || []);
      setCacheStatus(cacheHeader || (data.cached ? 'HIT' : 'MISS'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDoctors();
  }, [availableOnly]);

  function handleBookClick(doctor) {
    if (!user) {
      navigate('/login');
      return;
    }
    setSelectedDoctor(doctor);
  }

  function handleBooked(appointment) {
    setSelectedDoctor(null);
    setBookingSuccess(
      `Booked ${appointment.appointmentNo} with ${appointment.doctorId?.name} on ${appointment.date} at ${appointment.timeSlot} (₹${appointment.fee}).`
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Clinic Doctors</h1>
          <p className="muted" style={{ margin: 0 }}>
            Book in-person or video consultations (20% off on video visits).
          </p>
        </div>
        {cacheStatus && (
          <span className="user-pill">Cache: {cacheStatus}</span>
        )}
      </div>

      {bookingSuccess && (
        <div className="alert alert-success">{bookingSuccess}</div>
      )}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="row">
          <input
            type="text"
            className="input"
            style={{ maxWidth: 280 }}
            placeholder="Filter by specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="btn btn-secondary" onClick={loadDoctors}>
            Search
          </button>
          <label className="row" style={{ cursor: 'pointer', fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
            />
            Available only
          </label>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading doctors...</p>
      ) : doctors.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>No doctors match your filter.</p>
        </div>
      ) : (
        <div className="grid">
          {doctors.map((doc) => (
            <div key={doc._id} className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{doc.name}</h3>
                <span
                  className={`badge ${
                    doc.isAvailable ? 'badge-completed' : 'badge-cancelled'
                  }`}
                >
                  {doc.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <p className="muted" style={{ margin: '6px 0 12px' }}>
                {doc.specialization}
              </p>
              <p style={{ margin: '0 0 14px', fontSize: '0.92rem' }}>
                In-person: <strong>₹{doc.consultationFee}</strong> · Video:{' '}
                <strong>₹{Math.round(doc.consultationFee * 0.8)}</strong>
              </p>
              <button
                type="button"
                className="btn"
                style={{ width: '100%' }}
                disabled={!doc.isAvailable || (user && user.role === 'doctor')}
                onClick={() => handleBookClick(doc)}
              >
                {!doc.isAvailable
                  ? 'Currently Unavailable'
                  : user?.role === 'doctor'
                  ? 'Patient / Admin Only'
                  : 'Book Appointment'}
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedDoctor && (
        <BookingModal
          doctor={selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
          onBooked={handleBooked}
        />
      )}
    </div>
  );
}
