import { sendError } from '../utils/response.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.originalUrl}`, 404);
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, `File exceeds ${env.maxUploadMb}MB upload limit`, 400);
    }
    return sendError(res, err.message || 'File upload failed', 400);
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return sendError(res, `Duplicate value for ${field}`, 409);
  }

  if (err?.name === 'ValidationError') {
    return sendError(res, err.message, 400);
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status >= 500 && env.isProd ? 'Internal server error' : err.message || 'Internal server error';

  if (status >= 500) {
    console.error('[errorHandler]', err);
  }

  return sendError(res, message, status);
}
