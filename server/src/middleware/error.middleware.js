// ============================================
// error.middleware.js - Global Error Handling
// ============================================
// Catches errors from anywhere in the app and
// sends a clean error response to the client.
//
// Express 5.x automatically catches async errors,
// so we don't need express-async-errors!
// Reference: Error handling middleware - reference-backend.md
// ============================================

/**
 * 404 Handler - When a route doesn't exist.
 */
export const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: 'The requested route was not found.',
  });
};

/**
 * Global Error Handler - Catches all unhandled errors.
 * Express knows this is an error handler because
 * it has 4 parameters: (err, req, res, next)
 */
export const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body is too large.',
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode <= 599
      ? err.statusCode
      : 500;
  if (statusCode >= 500) {
    console.error('Unhandled API error', {
      name: err.name || 'Error',
      statusCode,
      method: req.method,
      path: req.path,
      failureStage: err.failureStage || null,
    });
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode < 500 && typeof err.message === 'string'
        ? err.message
        : 'Something went wrong on the server.',
  });
};
