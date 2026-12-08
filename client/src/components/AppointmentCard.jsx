const STATUS_COLOR_MAP = {
  booked: '#1565c0',
  'checked-in': '#0d7c75',
  'in-consultation': '#e65100',
  completed: '#2e7d32',
  cancelled: '#616161',
};

function formatDateDDMMYYYY(dateStr) {
  if (!dateStr) return '';
  const isoDay = String(dateStr).slice(0, 10);
  const parts = isoDay.split('-');
  if (parts.length !== 3) return String(dateStr);
  const [year, month, day] = parts;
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
  const pillColor = STATUS_COLOR_MAP[status] || '#616161';

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <strong>{appointmentNo}</strong>
        <span
          className="badge"
          style={{
            backgroundColor: pillColor,
            color: '#ffffff',
          }}
        >
          {status}
        </span>
      </div>

      <p style={{ margin: '4px 0', fontWeight: 600 }}>{doctorName}</p>

      <p className="muted" style={{ margin: '4px 0' }}>
        Date: {formatDateDDMMYYYY(date)} · Slot: {timeSlot}
      </p>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
        <div className="row">
          <span style={{ textTransform: 'capitalize', fontSize: '0.9rem' }}>
            {visitType}
          </span>
          {visitType === 'video' && (
            <span
              className="badge"
              style={{
                backgroundColor: '#e8f1fc',
                color: '#1565c0',
              }}
            >
              VIDEO
            </span>
          )}
        </div>
        <strong>₹{fee}</strong>
      </div>

      {status === 'booked' && (
        <div style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
