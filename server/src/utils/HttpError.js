/**
 * Error carrying an HTTP status code. Thrown by services / route handlers and
 * converted to a JSON response by the routes' catch blocks and the global
 * error handler in app.js.
 */
class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

module.exports = { HttpError };

/**
 * Sends a uniform JSON error response for a caught error.
 * Unknown errors fall back to HTTP 500 and the provided generic message.
 */
function sendError(res, err, fallbackMessage) {
  res.status(err.statusCode || 500).json({ error: err.message || fallbackMessage });
}

module.exports.sendError = sendError;
