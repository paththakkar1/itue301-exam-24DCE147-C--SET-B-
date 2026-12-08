import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import AppointmentCard from '../components/AppointmentCard';

export default function MyAppointmentsPage() {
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

  async function handleCancel(appointmentNo) {
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!target) return;

    setError('');
    try {
      const { data } = await apiFetch(`/appointments/${target._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setAppointments((prev) =>
        prev.map((item) => (item._id === target._id ? data.appointment : item))
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Appointments</h1>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={loadAppointments}
        >
          Refresh
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading your appointments...</p>
      ) : appointments.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            You have no appointments yet.
          </p>
        </div>
      ) : (
        <div className="grid">
          {appointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
