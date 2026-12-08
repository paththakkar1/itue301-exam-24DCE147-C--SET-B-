import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span>+ MediSlot</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink to="/" className="nav-link" end>
            Doctors
          </NavLink>

          {user?.role === 'patient' && (
            <NavLink to="/my-appointments" className="nav-link">
              My Appointments
            </NavLink>
          )}

          {user?.role === 'doctor' && (
            <NavLink to="/doctor-queue" className="nav-link">
              Visit Queue
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className="nav-link">
              Admin Panel
            </NavLink>
          )}

          {user ? (
            <>
              <span className="user-pill">
                {user.name} ({user.role})
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="btn btn-sm">
                Register
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
