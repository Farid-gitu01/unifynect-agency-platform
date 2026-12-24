import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const clientSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    companyName: { type: String, required: true, trim: true, maxlength: 160 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    businessCategory: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Active', 'Onboarding', 'Paused', 'Completed', 'Inactive'],
      default: 'Active',
      index: true,
    },
    registrationDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    notes: { type: String, trim: true, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  defaultSchemaOptions
);

clientSchema.index({ companyName: 'text', fullName: 'text', email: 'text', location: 'text' });

export const Client = mongoose.model('Client', clientSchema);
