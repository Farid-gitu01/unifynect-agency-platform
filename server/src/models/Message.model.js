import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    sender: { type: String, required: true, trim: true },
    senderRole: { type: String, enum: ['Agency', 'Client'], default: 'Agency' },
    text: { type: String, required: true, trim: true },
    status: { type: String, trim: true, default: 'Sent' },
    timestamp: { type: String, default: () => new Date().toISOString().slice(0, 19) },
  },
  defaultSchemaOptions
);

export const Message = mongoose.model('Message', messageSchema);
