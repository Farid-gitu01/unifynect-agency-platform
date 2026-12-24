import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const expenseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Software', 'Hosting', 'Domain', 'Marketing', 'Equipment', 'Travel', 'Other'],
      default: 'Software',
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true, index: true },
    paymentMethod: { type: String, trim: true, default: 'Corporate Card (Demo)' },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    status: {
      type: String,
      enum: ['Paid', 'Reimbursable', 'Pending', 'Scheduled'],
      default: 'Paid',
      index: true,
    },
    description: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

export const Expense = mongoose.model('Expense', expenseSchema);
