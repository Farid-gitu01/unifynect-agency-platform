import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    targetRoles: { type: [String], default: ['Admin', 'Manager'] },
    title: { type: String, required: true, trim: true },
    detail: { type: String, required: true, trim: true },
    path: { type: String, trim: true, default: '/' },
    unread: { type: Boolean, default: true, index: true },
    dedupeKey: { type: String, default: null, index: true },
  },
  defaultSchemaOptions
);

export const Notification = mongoose.model('Notification', notificationSchema);
