import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { startScheduler, stopScheduler } from './jobs/scheduler.js';
import { logger } from './utils/logger.js';

const app = createApp();
let server = null;

async function startServer() {
  await connectDatabase();
  startScheduler();

  server = app.listen(env.port, () => {
    logger.info(
      `Unifynect API server listening on port ${env.port} (${env.nodeEnv}) at ${env.apiPrefix}`
    );
  });
}

async function shutdown(signal) {
  logger.info(`Received ${signal}. Closing HTTP server, scheduler, and database connections...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await stopScheduler().catch(() => {});
  await disconnectDatabase().catch(() => {});
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', {
    message: reason instanceof Error ? reason.message : String(reason),
  });
});

process.on('uncaughtException', async (err) => {
  logger.error('Uncaught Exception', { message: err.message });
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});

startServer().catch(async (err) => {
  logger.error('Failed to start Unifynect API server', { message: err.message });
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
