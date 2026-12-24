import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[env.cookieName];
  if (!token) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Invalid or expired session token.', 401, 'INVALID_TOKEN');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'Active') {
    throw new AppError('User account is inactive or no longer exists.', 401, 'UNAUTHORIZED');
  }

  req.user = user;
  next();
});

/**
 * Server-side Role-Based Access Control middleware.
 * Supports Admin, Manager, Developer, Staff, and Client roles.
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Role "${req.user.role}" is not permitted to access this resource.`,
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

/**
 * Resolves the effective clientId for Client Portal endpoints:
 * - Client role is locked strictly to req.user.clientId (prevents IDOR)
 * - Admin / Manager can inspect a specific client via ?clientId=...
 */
export function resolveAuthorizedClientId(req) {
  if (req.user.role === 'Client') {
    if (!req.user.clientId) {
      throw new AppError('Client user is not linked to a client record.', 403, 'CLIENT_UNLINKED');
    }
    if (req.query.clientId && String(req.query.clientId) !== String(req.user.clientId)) {
      throw new AppError('Clients may only access their own portal records.', 403, 'FORBIDDEN');
    }
    return String(req.user.clientId);
  }
  return req.query.clientId ? String(req.query.clientId) : null;
}
