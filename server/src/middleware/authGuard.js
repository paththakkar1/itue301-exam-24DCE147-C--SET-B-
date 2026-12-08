import jwt from 'jsonwebtoken';

/**
 * Verify Bearer JWT and attach req.user = { id, role }.
 */
export function authGuard(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token required',
    });
  }

  const token = authHeader.slice(7).trim();
  const jwtSecret = process.env.JWT_SECRET || 'medislot_dev_secret';

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = { id: decoded.id, role: decoded.role };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
}
