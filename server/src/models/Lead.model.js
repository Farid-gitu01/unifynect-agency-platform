import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const leadSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true },
    companyName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    serviceInterest: {
      type: String,
      enum: ['Website Design & Development', 'Website Redesign'],
      default: 'Website Design & Development',
    },
    source: { type: String, trim: true, default: 'Website Inquiry' },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'],
      default: 'New',
      index: true,
    },
    estimatedBudget: { type: Number, min: 0, default: 0 },
    followUpDate: { type: String, default: '' },
    notes: { type: String, trim: true, default: '' },
    convertedClientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  defaultSchemaOptions
);

export const Lead = mongoose.model('Lead', leadSchema);
