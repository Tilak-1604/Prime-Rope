import { ApiError } from '../utils/ApiError.js';
import { verifyAuthToken } from '../utils/auth.js';

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  const user = verifyAuthToken(token);
  if (!user) {
    return next(new ApiError(401, 'Authentication required. Please sign in.'));
  }

  req.user = user;
  return next();
}
