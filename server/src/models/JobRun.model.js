import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const JOB_NAMES = [
  'overdue-invoice-sweep',
  'upcoming-deadline-reminders',
  'expired-contract-sweep',
];

const JOB_STATUSES = ['pending', 'running', 'completed', 'failed', 'skipped'];

const jobRunSchema = new mongoose.Schema(
  {
    jobName: { type: String, enum: JOB_NAMES, required: true, index: true },
    windowKey: { type: String, required: true, trim: true },
    status: { type: String, enum: JOB_STATUSES, default: 'pending', index: true },
    attempts: { type: Number, min: 0, default: 0 },
    maxAttempts: { type: Number, min: 1, default: 3 },
    lockedUntil: { type: Date, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    nextRetryAt: { type: Date, default: null },
    summary: { type: mongoose.Schema.Types.Mixed, default: {} },
    lastError: { type: String, default: null, maxlength: 1000 },
  },
  defaultSchemaOptions
);

// Prevent duplicate execution of the same job within the same schedule window
jobRunSchema.index({ jobName: 1, windowKey: 1 }, { unique: true });

// Keep completed run logs compact on Atlas M0 free tier (90 days retention)
jobRunSchema.index(
  { completedAt: 1 },
  { expireAfterSeconds: 90 * 24 * 60 * 60, partialFilterExpression: { status: 'completed' } }
);

export const JobRun = mongoose.model('JobRun', jobRunSchema);
export { JOB_NAMES, JOB_STATUSES };
