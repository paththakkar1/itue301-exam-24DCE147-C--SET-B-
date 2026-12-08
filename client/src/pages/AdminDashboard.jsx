import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState({
    name: '',
    specialization: '',
    consultationFee: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function loadAll() {
    setError('');
    try {
      const [docRes, apptRes, evtRes] = await Promise.all([
        apiFetch('/doctors'),
        apiFetch('/appointments'),
        apiFetch('/appointments/events'),
      ]);
      setDoctors(docRes.data.doctors || []);
      setAppointments(apptRes.data.appointments || []);
      setEvents(evtRes.data.events || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddDoctor(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiFetch('/doctors', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          specialization: form.specialization,
          consultationFee: Number(form.consultationFee),
        }),
      });
      setForm({ name: '', specialization: '', consultationFee: '' });
      setSuccess('Doctor added and cache refreshed.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleAvailability(doc) {
    try {
      await apiFetch(`/doctors/${doc._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: !doc.isAvailable }),
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>Admin Panel</h1>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadAll}>
          Refresh All
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', marginBottom: 20 }}>
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Add Doctor</h2>
          <form onSubmit={handleAddDoctor}>
            <div className="field">
              <label htmlFor="doc-name">Doctor Name</label>
              <input
                id="doc-name"
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Dr. Ananya Rao"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="doc-spec">Specialization</label>
              <input
                id="doc-spec"
                className="input"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                placeholder="Cardiology"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="doc-fee">Consultation Fee (₹)</label>
              <input
                id="doc-fee"
                type="number"
                min="0"
                className="input"
                value={form.consultationFee}
                onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                placeholder="500"
                required
              />
            </div>
            <button type="submit" className="btn">Add Doctor</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Manage Doctors ({doctors.length})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Fee</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {doctors.map((doc) => (
                  <tr key={doc._id}>
                    <td>
                      <strong>{doc.name}</strong>
                      <div className="muted" style={{ fontSize: '0.8rem' }}>{doc.specialization}</div>
                    </td>
                    <td>₹{doc.consultationFee}</td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${doc.isAvailable ? 'btn-secondary' : 'btn-danger'}`}
                        onClick={() => toggleAvailability(doc)}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
          All Appointments ({appointments.length})
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>No.</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date & Slot</th>
                <th>Type</th>
                <th>Fee</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => (
                <tr key={appt._id}>
                  <td><strong>{appt.appointmentNo}</strong></td>
                  <td>{appt.patientId?.name}</td>
                  <td>{appt.doctorId?.name}</td>
                  <td>{String(appt.date).slice(0, 10)} · {appt.timeSlot}</td>
                  <td style={{ textTransform: 'capitalize' }}>{appt.visitType}</td>
                  <td>₹{appt.fee}</td>
                  <td><StatusBadge status={appt.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>
          Async Event Log (Node.js EventEmitter)
        </h2>
        {events.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No events recorded yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem' }}>
            {events.slice(0, 10).map((evt, idx) => (
              <li key={idx} style={{ marginBottom: 4 }}>
                <strong>{evt.type}</strong> — <code>{JSON.stringify(evt.payload)}</code>{' '}
                <span className="muted">({new Date(evt.timestamp).toLocaleTimeString()})</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
