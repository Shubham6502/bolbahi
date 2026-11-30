export class AppError extends Error {
  constructor(message, statusCode = 400, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req, res) {
  res.status(404).json({
    error: 'API route not found',
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const payload = {
    error: statusCode >= 500 ? 'Internal server error' : err.message,
  };
  if (err.details) {
    payload.details = err.details;
  }
  if (err.code) {
    payload.code = err.code;
  }
  if (statusCode >= 500) {
    console.error('[BolBahi API Error]', err);
  }
  res.status(statusCode).json(payload);
}
