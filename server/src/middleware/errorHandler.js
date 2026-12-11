import mongoose from 'mongoose';
import { ZodError } from 'zod';
import env from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

function normalizeError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new ApiError(400, 'Validation failed', errors);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return new ApiError(400, 'Database validation failed', errors);
  }

  if (err instanceof mongoose.Error.CastError) {
    return new ApiError(400, `Invalid value for ${err.path}: ${err.value}`);
  }

  if (err?.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const message = fields.length
      ? `Duplicate value for ${fields.join(', ')}`
      : 'Duplicate record exists';
    return new ApiError(409, message);
  }

  if (err?.type === 'entity.parse.failed') {
    return new ApiError(400, 'Malformed JSON request body');
  }

  return new ApiError(
    err.statusCode || 500,
    err.message || 'Internal server error'
  );
}

export function errorHandler(err, req, res, _next) {
  const apiError = normalizeError(err);
  const statusCode = apiError.statusCode || 500;

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const responseBody = {
    success: false,
    message:
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Internal server error'
        : apiError.message,
    ...(apiError.errors?.length ? { errors: apiError.errors } : {}),
    ...(env.NODE_ENV === 'development' && statusCode >= 500
      ? { stack: err.stack }
      : {}),
  };

  res.status(statusCode).json(responseBody);
}
