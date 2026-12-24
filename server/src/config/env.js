import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const VALID_ENVS = new Set(['development', 'production', 'test']);
const rawNodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
const nodeEnv = VALID_ENVS.has(rawNodeEnv) ? rawNodeEnv : 'development';

const parsedPort = Number.parseInt(process.env.PORT || '5000', 10);
if (Number.isNaN(parsedPort) || parsedPort <= 0 || parsedPort > 65535) {
  throw new Error(`Invalid PORT configuration: "${process.env.PORT}"`);
}

const rawOrigins =
  process.env.CORS_ORIGIN ||
  'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174';

const corsOrigins = rawOrigins
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const rawPrefix = (process.env.API_PREFIX || '/api/v1').trim();
const apiPrefix = rawPrefix.startsWith('/') ? rawPrefix : `/${rawPrefix}`;

const rawJwtSecret = (process.env.JWT_SECRET || '').trim();
if (nodeEnv === 'production' && rawJwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

const cookieSameSite = (process.env.COOKIE_SAME_SITE || 'lax').trim().toLowerCase();
const cookieSecure =
  process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === 'true'
    : nodeEnv === 'production';

const parsedJobInterval = Number.parseInt(process.env.JOB_INTERVAL_MS || String(6 * 60 * 60 * 1000), 10);
const jobIntervalMs =
  Number.isNaN(parsedJobInterval) || parsedJobInterval < 60000
    ? 6 * 60 * 60 * 1000
    : parsedJobInterval;

const parsedJobDelay = Number.parseInt(process.env.JOB_INITIAL_DELAY_MS || '15000', 10);
const jobInitialDelayMs =
  Number.isNaN(parsedJobDelay) || parsedJobDelay < 1000 ? 15000 : parsedJobDelay;

const jobsEnabled =
  process.env.JOBS_ENABLED !== undefined
    ? process.env.JOBS_ENABLED === 'true'
    : nodeEnv !== 'test';

export const env = Object.freeze({
  nodeEnv,
  isDevelopment: nodeEnv === 'development',
  isProduction: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: parsedPort,
  apiPrefix,
  corsOrigins,
  logFormat: process.env.LOG_FORMAT || (nodeEnv === 'production' ? 'combined' : 'dev'),
  trustProxy: process.env.TRUST_PROXY === 'true' || nodeEnv === 'production',

  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  mongodbTransactions: process.env.MONGODB_TRANSACTIONS === 'true',

  jobsEnabled,
  jobIntervalMs,
  jobInitialDelayMs,

  jwtSecret: rawJwtSecret || 'dev_only_fallback_jwt_secret_change_in_env_32chars',
  jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  cookieName: (process.env.COOKIE_NAME || 'unifynect_token').trim(),
  csrfCookieName: (process.env.CSRF_COOKIE_NAME || 'unifynect_csrf').trim(),
  cookieSecure,
  cookieSameSite: ['lax', 'strict', 'none'].includes(cookieSameSite) ? cookieSameSite : 'lax',

  cloudinaryCloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
  cloudinaryApiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
  cloudinaryApiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  cloudinaryFolder: (process.env.CLOUDINARY_FOLDER || 'unifynect-assets').trim(),
});
