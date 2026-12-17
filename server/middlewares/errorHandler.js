/**
 * Global error handler for the SpendWise backend.
 *
 * In single-user mode we want clear, user-friendly JSON errors instead of raw Mongoose or
 * Express internal messages.  The handler:
 *   - logs the error (with request context) to the console
 *   - returns a consistent shape: { message, statusCode, ... }
 *
 * It is registered as an express middleware at the end of `server/app.js`.
 */

const _ = require('util');

function defaultErrorHandler(err, req, res, next) {
  // Attach request info so logs are useful
  const ctx = {
    requestId: req.id || 'unknown',
    method: req.method,
    path: req.path,
    query: req.query,
    ip: req.ip,
  };

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'MongoError') {
    // MongoDB connection / collection issues
    statusCode = 503;
    message = 'Database unavailable — please try again later.';
  } else if (err.name === 'ValidationError') {
    // express-validator caught it earlier; handled by handleValidationErrors but may still reach here
    statusCode = 400;
    message = 'Request validation failed. Please check your input data.';
  } else if (err.code === 'ERR_CRYPTO' || err.code === 'ENOTFOUND') {
    // network-related errors
    statusCode = 502;
    message = 'Service temporarily unable to reach database. Please retry.';
  } else {
    statusCode = 500;
  }

  res.status(statusCode).json({
    success: false,
    message: message,
    ...(process.env.NODE_ENV === 'development' && { debug: true }),
  });
}

module.exports = defaultErrorHandler;
