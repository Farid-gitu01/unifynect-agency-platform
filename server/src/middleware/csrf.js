import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString('hex');
}

export function setCsrfCookie(res, token = generateCsrfToken()) {
  res.cookie(env.csrfCookieName, token, {
    httpOnly: false, // Readable by frontend JS for double-submit X-CSRF-Token header
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

/**
 * Double-submit cookie CSRF protection for cookie-authenticated mutations.
 * Exempts /auth/login and /auth/logout so session bootstrap and logout remain reliable.
 */
export function verifyCsrf(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const normalizedPath = `${req.baseUrl || ''}${req.path || ''}`;
  if (normalizedPath.endsWith('/auth/login') || normalizedPath.endsWith('/auth/logout')) {
    return next();
  }

  // Only enforce CSRF when an HTTP-only auth cookie is present
  const authCookie = req.cookies?.[env.cookieName];
  if (!authCookie) {
    return next();
  }

  const csrfCookie = req.cookies?.[env.csrfCookieName];
  const csrfHeader = req.get('x-csrf-token');

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new AppError('Invalid or missing CSRF token.', 403, 'CSRF_INVALID'));
  }

  return next();
}
