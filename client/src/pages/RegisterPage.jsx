import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'patient',
    specialization: '',
    consultationFee: '',
    isAvailable: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload =
        form.role === 'doctor'
          ? {
              ...form,
              consultationFee: Number(form.consultationFee),
            }
          : {
              name: form.name,
              email: form.email,
              phone: form.phone,
              password: form.password,
              role: form.role,
            };
      const user = await register(payload);
      if (user.role === 'doctor') navigate('/doctor-queue');
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 440 }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>Create Account</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className="input"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-phone">Phone</label>
            <input
              id="reg-phone"
              type="tel"
              className="input"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="reg-role">Role</label>
            <select
              id="reg-role"
              className="select"
              value={form.role}
              onChange={(e) => updateField('role', e.target.value)}
            >
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          {form.role === 'doctor' && (
            <>
              <div className="field">
                <label htmlFor="reg-spec">Specialization</label>
                <input
                  id="reg-spec"
                  type="text"
                  className="input"
                  placeholder="e.g. Cardiology"
                  value={form.specialization}
                  onChange={(e) => updateField('specialization', e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="reg-fee">Consultation Fee (₹)</label>
                <input
                  id="reg-fee"
                  type="number"
                  min="0"
                  className="input"
                  placeholder="e.g. 500"
                  value={form.consultationFee}
                  onChange={(e) => updateField('consultationFee', e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label className="row" style={{ cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => updateField('isAvailable', e.target.checked)}
                  />
                  Available for appointments
                </label>
              </div>
            </>
          )}
          <button type="submit" className="btn" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating...' : 'Register'}
          </button>
        </form>
        <p className="muted" style={{ marginTop: 14 }}>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}
