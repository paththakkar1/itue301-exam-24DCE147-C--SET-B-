import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}
          className="brand"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-mark">M</span>
          <span>MediSlot</span>
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-label="Toggle navigation"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <div className={`nav-collapse ${menuOpen ? 'open' : ''}`}>
          <nav className="nav-links">
            {!token && (
              <Link to="/" className={isActive('/')} onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
            )}

            {token && role === 'patient' && (
              <>
                <Link to="/book" className={isActive('/book')} onClick={() => setMenuOpen(false)}>
                  Book Appointment
                </Link>
                <Link
                  to="/my-appointments"
                  className={isActive('/my-appointments')}
                  onClick={() => setMenuOpen(false)}
                >
                  My Appointments
                </Link>
              </>
            )}

            {token && role === 'doctor' && (
              <Link to="/doctor" className={isActive('/doctor')} onClick={() => setMenuOpen(false)}>
                Doctor Panel
              </Link>
            )}
          </nav>

          {token && (
            <div className="nav-user">
              <span className="user-meta">
                {user?.name} <span className="role-pill">{role}</span>
              </span>
              <button type="button" className="btn-nav-logout" onClick={handleLogout}>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
