/**
 * 404 handler for unknown routes.
 */
export function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Global error handler mapping Mongoose errors to structured JSON with no stack trace.
 */
export function errorHandler(err, req, res, _next) {
  if (err?.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: errors[0] || 'Validation failed',
      errors,
    });
  }

  if (err?.code === 11000) {
    const duplicateFields = Object.keys(err.keyPattern || {});
    const message = duplicateFields.includes('email')
      ? 'Email is already registered'
      : duplicateFields.includes('timeSlot')
      ? 'This doctor and time slot is already booked'
      : `Duplicate value for: ${duplicateFields.join(', ') || 'unique field'}`;
    return res.status(409).json({
      success: false,
      message,
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'ID'} format`,
    });
  }

  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}
