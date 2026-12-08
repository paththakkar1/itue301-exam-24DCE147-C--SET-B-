import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  requiredRole,
  roles,
  redirectTo = '/',
  children,
}) {
  const { token, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <p className="muted">Loading...</p>
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/" replace />;
  }

  const allowedRoles = requiredRole ? [requiredRole] : roles;
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
