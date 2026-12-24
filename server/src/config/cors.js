import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

export const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients (curl, health checks, server-to-server)
    if (!origin) {
      return callback(null, true);
    }
    if (env.corsOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new AppError(`Origin "${origin}" is not allowed by CORS`, 403, 'CORS_FORBIDDEN'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
};
