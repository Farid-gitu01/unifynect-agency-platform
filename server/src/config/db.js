import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let listenersAttached = false;

export async function connectDatabase() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured. Set MONGODB_URI in server/.env.');
  }

  if (!listenersAttached) {
    mongoose.connection.on('connected', () => {
      logger.info('MongoDB connection established.');
    });
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error', { message: err.message });
    });
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected.');
    });
    listenersAttached = true;
  }

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB connection closed gracefully.');
  }
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Runs an operation inside a Mongoose transaction only when replica set
 * transactions are enabled and supported by the deployment.
 */
export async function withOptionalTransaction(fn) {
  if (!env.mongodbTransactions) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}
