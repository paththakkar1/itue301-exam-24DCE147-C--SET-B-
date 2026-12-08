const STATUS_COLORS = {
  booked: 'badge-blue',
  'checked-in': 'badge-teal',
  'in-consultation': 'badge-orange',
  completed: 'badge-green',
  cancelled: 'badge-grey',
};

function formatDateDDMMYYYY(dateValue) {
  if (!dateValue) return '-';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '-';
  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = STATUS_COLORS[status] || 'badge-grey';

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-name">{doctorName}</h3>
        </div>
        <div className="card-badges">
          {visitType === 'video' && <span className="badge badge-video">VIDEO</span>}
          <span className={`badge ${statusClass}`}>{status}</span>
        </div>
      </div>

      <div className="card-details">
        <div className="detail-item">
          <span className="detail-label">Date</span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Time Slot</span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Visit Type</span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Consultation Fee</span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel Appointment
          </button>
        </div>
      )}
    </article>
  );
}
