const { AppError } = require('../errors/app-error');
const { logger } = require('../config/logger');

function notFoundHandler(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const duplicateKey = error?.code === 11000;
  const validationError = error?.name === 'ValidationError' || error?.name === 'CastError';
  const malformedJson = error?.type === 'entity.parse.failed';
  const status = error instanceof AppError ? error.status : duplicateKey ? 409 : validationError || malformedJson ? 400 : 500;
  const code = error instanceof AppError ? error.code : duplicateKey ? 'DUPLICATE_RESOURCE' : validationError ? 'VALIDATION_ERROR' : malformedJson ? 'INVALID_JSON' : 'INTERNAL_ERROR';
  const message = error instanceof AppError ? error.message :
    duplicateKey ? 'A resource with that unique value already exists.' :
      validationError ? 'The submitted data is invalid.' : malformedJson ? 'The request body is not valid JSON.' : 'An unexpected error occurred.';
  const details = error instanceof AppError ? error.details : undefined;
  if (error.headers && typeof error.headers === 'object') {
    for (const [name, value] of Object.entries(error.headers)) res.setHeader(name, value);
  }

  if (status >= 500) {
    logger.error({ err: error, requestId: req.id }, 'Request failed');
  }

  res.status(status).json({
    error: { code, message, ...(details ? { details } : {}) },
    meta: { correlationId: req.id || null }
  });
}

module.exports = { notFoundHandler, errorHandler };
