import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const organizationSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'default', unique: true, index: true },
    agencyName: { type: String, required: true, trim: true, default: 'UNIFYNECT' },
    tagline: {
      type: String,
      trim: true,
      default: 'Connecting Ideas. Building Digital Experiences.',
    },
    contactEmail: { type: String, trim: true, default: 'hello@unifynect.in' },
    contactPhone: { type: String, trim: true, default: '+91 98204 51290' },
    address: { type: String, trim: true, default: '42, 100 Feet Road, Indiranagar, Bengaluru 560038' },
    gstin: { type: String, trim: true, default: '29AABCU9603R1ZM' },
    currency: { type: String, trim: true, default: 'INR (₹)' },
    timezone: { type: String, trim: true, default: 'Asia/Kolkata (IST, UTC+05:30)' },
    defaultTaxRate: { type: Number, min: 0, max: 28, default: 18 },
  },
  defaultSchemaOptions
);

export const Organization = mongoose.model('Organization', organizationSchema);
