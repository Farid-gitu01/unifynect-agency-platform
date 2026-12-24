import { env } from '../config/env.js';
import { isDatabaseConnected } from '../config/db.js';
import { JobRun } from '../models/JobRun.model.js';
import { logger } from '../utils/logger.js';
import { JOB_REGISTRY } from './handlers.js';

const LEASE_DURATION_MS = 5 * 60 * 1000; // 5-minute lease prevents concurrent duplicate runs
const RETRY_DELAYS_MS = [30 * 1000, 2 * 60 * 1000, 10 * 60 * 1000];
const DEFAULT_MAX_ATTEMPTS = 3;

let initialTimer = null;
let intervalTimer = null;
let activeRetryTimers = new Set();
let activeCyclePromise = null;
let isShuttingDown = false;
let lastRunAt = null;
let lastStatus = 'idle';

function getDefaultWindowKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeErrorMessage(err) {
  const raw = err instanceof Error ? err.message : String(err);
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s"'`]+/gi, 'mongodb$1://[REDACTED]')
    .slice(0, 1000);
}

/**
 * Acquires an atomic lease on (jobName, windowKey) in MongoDB so duplicate execution
 * cannot happen within the same window or across multiple Node.js instances.
 */
async function acquireJobLease(jobName, windowKey, { force = false } = {}) {
  const now = new Date();
  const leaseExpiry = new Date(now.getTime() + LEASE_DURATION_MS);

  const existing = await JobRun.findOne({ jobName, windowKey });
  if (existing && !force && existing.status === 'completed') {
    return { acquired: false, reason: 'already_completed', run: existing };
  }
  if (
    existing &&
    existing.status === 'running' &&
    existing.lockedUntil &&
    existing.lockedUntil > now
  ) {
    return { acquired: false, reason: 'lease_held', run: existing };
  }
  if (existing && !force && existing.status === 'failed' && existing.attempts >= existing.maxAttempts) {
    return { acquired: false, reason: 'max_attempts_reached', run: existing };
  }

  try {
    const query = existing
      ? {
          _id: existing._id,
          $or: [
            { status: { $ne: 'running' } },
            { lockedUntil: null },
            { lockedUntil: { $lte: now } },
          ],
        }
      : { jobName, windowKey };

    const update = {
      $set: {
        status: 'running',
        lockedUntil: leaseExpiry,
        startedAt: now,
        nextRetryAt: null,
      },
      $setOnInsert: {
        jobName,
        windowKey,
        maxAttempts: DEFAULT_MAX_ATTEMPTS,
      },
      $inc: { attempts: 1 },
    };

    const acquiredRun = await JobRun.findOneAndUpdate(query, update, {
      upsert: !existing,
      returnDocument: 'after',
    });

    if (!acquiredRun) {
      return { acquired: false, reason: 'race_lost', run: null };
    }
    return { acquired: true, reason: 'ok', run: acquiredRun };
  } catch (err) {
    if (err && err.code === 11000) {
      return { acquired: false, reason: 'race_lost', run: null };
    }
    throw err;
  }
}

export async function executeJob(jobName, options = {}) {
  const handler = options.handler || JOB_REGISTRY[jobName];
  if (!handler) {
    throw new Error(`Unknown background job: "${jobName}"`);
  }

  const windowKey = options.windowKey || getDefaultWindowKey();
  const lease = await acquireJobLease(jobName, windowKey, { force: Boolean(options.force) });
  if (!lease.acquired) {
    return { jobName, windowKey, skipped: true, reason: lease.reason };
  }

  const run = lease.run;
  try {
    const summary = await handler(options.now || new Date());
    const completed = await JobRun.findByIdAndUpdate(
      run._id,
      {
        $set: {
          status: 'completed',
          lockedUntil: null,
          completedAt: new Date(),
          nextRetryAt: null,
          summary: summary || {},
          lastError: null,
        },
      },
      { returnDocument: 'after' }
    );
    logger.info(`Job completed: ${jobName} (${windowKey})`, summary);
    return { jobName, windowKey, skipped: false, status: 'completed', run: completed.toJSON() };
  } catch (err) {
    const message = sanitizeErrorMessage(err);
    const shouldRetry = run.attempts < run.maxAttempts && !isShuttingDown;
    const retryDelay = RETRY_DELAYS_MS[Math.min(run.attempts - 1, RETRY_DELAYS_MS.length - 1)];
    const nextRetryAt = shouldRetry ? new Date(Date.now() + retryDelay) : null;

    await JobRun.findByIdAndUpdate(run._id, {
      $set: {
        status: shouldRetry ? 'pending' : 'failed',
        lockedUntil: null,
        nextRetryAt,
        lastError: message,
      },
    });

    logger.error(`Job failed: ${jobName} (${windowKey}) attempt ${run.attempts}/${run.maxAttempts}`, {
      message,
      willRetry: shouldRetry,
    });

    if (shouldRetry && options.scheduleRetry !== false) {
      const timer = setTimeout(() => {
        activeRetryTimers.delete(timer);
        if (!isShuttingDown && isDatabaseConnected()) {
          executeJob(jobName, { windowKey }).catch(() => {});
        }
      }, retryDelay);
      if (timer.unref) timer.unref();
      activeRetryTimers.add(timer);
    }

    return {
      jobName,
      windowKey,
      skipped: false,
      status: shouldRetry ? 'pending' : 'failed',
      error: message,
    };
  }
}

export async function runAllScheduledJobs(options = {}) {
  if (!isDatabaseConnected()) {
    return { skipped: true, reason: 'database_disconnected', results: [] };
  }
  lastStatus = 'running';
  const results = [];
  try {
    for (const jobName of Object.keys(JOB_REGISTRY)) {
      if (isShuttingDown) break;
      const res = await executeJob(jobName, options);
      results.push(res);
    }
    lastRunAt = new Date().toISOString();
    lastStatus = 'idle';
    return { skipped: false, results };
  } catch (err) {
    lastStatus = 'error';
    logger.error('Background job cycle error', { message: sanitizeErrorMessage(err) });
    throw err;
  }
}

export function startScheduler() {
  if (!env.jobsEnabled) {
    lastStatus = 'disabled';
    logger.info('Background job scheduler disabled via JOBS_ENABLED=false.');
    return;
  }
  if (intervalTimer || initialTimer) {
    return;
  }
  isShuttingDown = false;
  lastStatus = 'idle';

  const triggerCycle = () => {
    if (isShuttingDown || activeCyclePromise || !isDatabaseConnected()) return;
    activeCyclePromise = runAllScheduledJobs()
      .catch(() => {})
      .finally(() => {
        activeCyclePromise = null;
      });
  };

  initialTimer = setTimeout(() => {
    initialTimer = null;
    triggerCycle();
  }, env.jobInitialDelayMs);
  if (initialTimer.unref) initialTimer.unref();

  intervalTimer = setInterval(triggerCycle, env.jobIntervalMs);
  if (intervalTimer.unref) intervalTimer.unref();

  logger.info(
    `Background job scheduler started (initial delay ${env.jobInitialDelayMs}ms, interval ${env.jobIntervalMs}ms).`
  );
}

export async function stopScheduler(timeoutMs = 5000) {
  isShuttingDown = true;
  if (initialTimer) {
    clearTimeout(initialTimer);
    initialTimer = null;
  }
  if (intervalTimer) {
    clearInterval(intervalTimer);
    intervalTimer = null;
  }
  for (const timer of activeRetryTimers) {
    clearTimeout(timer);
  }
  activeRetryTimers.clear();

  if (activeCyclePromise) {
    await Promise.race([
      activeCyclePromise.catch(() => {}),
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }
  logger.info('Background job scheduler stopped cleanly.');
}

export function getSchedulerStatus() {
  return {
    enabled: env.jobsEnabled,
    state: env.jobsEnabled ? lastStatus : 'disabled',
    intervalMs: env.jobIntervalMs,
    lastRunAt,
    registeredJobs: Object.keys(JOB_REGISTRY),
  };
}
