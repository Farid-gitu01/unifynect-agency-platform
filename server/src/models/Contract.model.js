import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const contractSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    value: { type: Number, min: 0, default: 0 },
    startDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    endDate: { type: String, required: true },
    status: {
      type: String,
      enum: ['Draft', 'Pending Signature', 'Active', 'Completed', 'Expired', 'Cancelled'],
      default: 'Draft',
      index: true,
    },
    terms: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

export const Contract = mongoose.model('Contract', contractSchema);
