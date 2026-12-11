import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

/**
 * Express middleware that validates req.body, req.query, and req.params
 * against provided Zod schemas and stores parsed outputs on req.validated.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      req.validated = req.validated || {};

      if (schemas.params) {
        req.validated.params = schemas.params.parse(req.params);
      }
      if (schemas.query) {
        req.validated.query = schemas.query.parse(req.query);
      }
      if (schemas.body) {
        req.validated.body = schemas.body.parse(req.body);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Validates that a route param is a valid MongoDB ObjectId.
 * @param {string} [paramName='id']
 */
export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params?.[paramName];
    if (!value || !mongoose.Types.ObjectId.isValid(value)) {
      return next(new ApiError(400, `Invalid ${paramName}: ${value}`));
    }
    return next();
  };
}
