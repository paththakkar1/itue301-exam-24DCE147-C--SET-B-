/**
 * Role-based access control middleware.
 * Returns 403 if req.user.role is not in allowed roles.
 * @param {...string} roles
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: insufficient role permissions',
      });
    }
    return next();
  };
}
