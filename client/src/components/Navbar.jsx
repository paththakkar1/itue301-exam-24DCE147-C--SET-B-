import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span>+ MediSlot</span>
        </Link>

        <nav className="nav-links">
          {!token ? (
            <>
              <Link to="/" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="btn btn-sm">
                Register
              </Link>
            </>
          ) : (
            <>
              {role !== 'doctor' && (
                <Link to="/book" className="nav-link">
                  Book Appointment
                </Link>
              )}
              {role === 'patient' && (
                <Link to="/my-appointments" className="nav-link">
                  My Appointments
                </Link>
              )}
              {role === 'doctor' && (
                <Link to="/doctor" className="nav-link">
                  Doctor Panel
                </Link>
              )}
              {role === 'admin' && (
                <Link to="/admin" className="nav-link">
                  Admin Panel
                </Link>
              )}

              <span className="user-pill">
                {user?.name} ({role})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
