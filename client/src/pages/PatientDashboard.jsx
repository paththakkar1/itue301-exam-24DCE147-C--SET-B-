import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function PatientDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadAppointments() {
    setLoading(true);
    setError('');
    try {
      const { data } = await apiFetch('/appointments/my');
      setAppointments(data.appointments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function handleCancel(id) {
    try {
      const { data } = await apiFetch(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setAppointments((prev) =>
        prev.map((item) => (item._id === id ? data.appointment : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Appointments</h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAppointments}>
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading your appointments...</p>
      ) : appointments.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            You have no appointments yet. Visit the Doctors page to book one.
          </p>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Appointment No</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Slot</th>
                <th>Visit</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td><strong>{appt.appointmentNo}</strong></td>
                  <td>
                    {appt.doctorId?.name || 'Doctor'}
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {appt.doctorId?.specialization}
                    </div>
                  </td>
                  <td>{appt.date}</td>
                  <td>{appt.timeSlot}</td>
                  <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                  <td>₹{appt.fee}</td>
                  <td><StatusBadge status={appt.status} /></td>
                  <td>
                    {(appt.status === 'booked' || appt.status === 'checked-in') && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleCancel(appt._id)}
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
