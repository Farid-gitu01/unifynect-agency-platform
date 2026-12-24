import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';
import { getSchedulerStatus } from '../jobs/scheduler.js';

export function getHealthStatus() {
  return {
    status: 'ok',
    service: 'unifynect-api',
    version: '2.0.0',
    environment: env.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

export function getReadinessStatus() {
  const dbReady = isDatabaseConnected();
  return {
    status: dbReady ? 'ready' : 'degraded',
    service: 'unifynect-api',
    environment: env.nodeEnv,
    checks: {
      server: 'up',
      database: dbReady ? 'connected' : 'disconnected',
      auth: 'jwt_httponly_cookie_active',
      scheduler: getSchedulerStatus().state,
      storage: isCloudinaryConfigured() ? 'cloudinary_configured' : 'cloudinary_not_configured',
      metaIntegration: 'deferred_future_phase',
    },
    timestamp: new Date().toISOString(),
  };
}
