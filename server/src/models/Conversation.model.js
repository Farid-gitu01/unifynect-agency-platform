import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const conversationSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    subject: { type: String, required: true, trim: true },
    unreadCount: { type: Number, min: 0, default: 0 },
    lastMessagePreview: { type: String, trim: true, default: '' },
    lastUpdated: { type: String, default: () => new Date().toISOString().slice(0, 19) },
  },
  defaultSchemaOptions
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
