import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import StatusBadge from '../components/StatusBadge';

const NEXT_ACTION = {
  booked: { nextStatus: 'checked-in', label: 'Check In' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Complete Visit' },
};

export default function DoctorPanel() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadQueue() {
    setLoading(true);
    setError('');
    try {
      const query = dateFilter ? `?date=${dateFilter}` : '';
      const { data } = await apiFetch(`/appointments/doctor${query}`);
      setDoctor(data.doctor);
      setAppointments(data.appointments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue();
  }, [dateFilter]);

  async function advanceVisit(id, nextStatus) {
    try {
      const { data } = await apiFetch(`/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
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
        <div>
          <h1>Doctor Panel — Visit Queue</h1>
          {doctor && (
            <p className="muted" style={{ margin: 0 }}>
              {doctor.name} — {doctor.specialization}
            </p>
          )}
        </div>
        <div className="row">
          <input
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          {dateFilter && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setDateFilter('')}
            >
              All Dates
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading queue...</p>
      ) : appointments.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>No appointments in queue.</p>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Appointment No</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Slot</th>
                <th>Type</th>
                <th>Status</th>
                <th>Move Visit</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const action = NEXT_ACTION[appt.status];
                return (
                  <tr key={appt._id}>
                    <td><strong>{appt.appointmentNo}</strong></td>
                    <td>
                      {appt.patientId?.name || 'Patient'}
                      <div className="muted" style={{ fontSize: '0.8rem' }}>
                        {appt.patientId?.phone}
                      </div>
                    </td>
                    <td>{String(appt.date).slice(0, 10)}</td>
                    <td>{appt.timeSlot}</td>
                    <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                    <td><StatusBadge status={appt.status} /></td>
                    <td>
                      {action ? (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => advanceVisit(appt._id, action.nextStatus)}
                        >
                          {action.label}
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
