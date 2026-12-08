import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL;

export default function DoctorPanel() {
  const { token, user } = useAuth();
  const [doctorProfile, setDoctorProfile] = useState(user?.doctorProfile || null);
  const [availabilityMsg, setAvailabilityMsg] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [nextStatus, setNextStatus] = useState('checked-in');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleToggleAvailability = async () => {
    if (!doctorProfile?._id) return;
    setAvailabilityMsg('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/doctors/${doctorProfile._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isAvailable: !doctorProfile.isAvailable }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Unable to update availability');
      }
      setDoctorProfile(data.doctor);
      setAvailabilityMsg(
        `Availability updated to ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      setError(err.message || 'Failed to update availability');
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/appointments/${appointmentId.trim()}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed');
      }
      setMessage(
        `Appointment ${data.appointment.appointmentNo} updated to "${data.appointment.status}".`
      );
      setAppointmentId('');
    } catch (err) {
      setError(err.message || 'Failed to update status');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="muted-text">
          Manage your clinic availability and advance patient consultation statuses.
        </p>
      </div>

      <div className="doctor-grid">
        <div className="card">
          <div className="doctor-identity-banner">
            <h2>{user?.name}</h2>
            <p>
              {doctorProfile
                ? `${doctorProfile.specialization} • Consultation Fee: ₹${doctorProfile.consultationFee}`
                : 'Clinic Physician'}
            </p>
          </div>

          {doctorProfile && (
            <div className="form-stack">
              <div className="fee-summary">
                <div>
                  <span className="fee-label">Booking Availability</span>
                  <p className="fee-note">Controls whether patients can book new slots.</p>
                </div>
                <span className={`avail-pill ${doctorProfile.isAvailable ? 'avail-yes' : 'avail-no'}`}>
                  {doctorProfile.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>

              {availabilityMsg && <div className="alert alert-success">{availabilityMsg}</div>}

              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={handleToggleAvailability}
              >
                {doctorProfile.isAvailable ? 'Set Status to Unavailable' : 'Set Status to Available'}
              </button>
            </div>
          )}
        </div>

        <div className="card">
          <h2>Appointment Status Updates</h2>
          <p className="muted-text">Forward-only clinic visit progression:</p>
          <div className="workflow-steps">
            <span className="workflow-chip">1. booked</span>
            <span className="workflow-chip">2. checked-in</span>
            <span className="workflow-chip">3. in-consultation</span>
            <span className="workflow-chip">4. completed</span>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          <form onSubmit={handleStatusUpdate} className="form-stack">
            <div className="form-group">
              <label htmlFor="apptNo">Appointment Number or ID</label>
              <input
                id="apptNo"
                type="text"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                placeholder="e.g. MS1796721438569662"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nextStatus">Next Status</label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary">
              Update Visit Status
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
