import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const paymentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', required: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    amount: { type: Number, required: true, min: 0 },
    paymentDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    method: { type: String, trim: true, default: 'NEFT / RTGS (Demo)' },
    transactionRef: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Paid (demo)', 'Failed (demo)', 'Refunded (demo)'],
      default: 'Paid (demo)',
      index: true,
    },
    notes: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

export const Payment = mongoose.model('Payment', paymentSchema);
