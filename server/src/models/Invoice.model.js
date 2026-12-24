import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const lineItemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, min: 0, default: 0 },
  },
  { _id: true }
);

const invoiceSchema = new mongoose.Schema(
  {
    code: { type: String, index: true },
    invoiceNumber: { type: String, required: true, unique: true, index: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    issueDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    dueDate: { type: String, required: true },
    discount: { type: Number, min: 0, default: 0 },
    taxRate: { type: Number, min: 0, max: 28, default: 18 },
    subtotal: { type: Number, min: 0, default: 0 },
    taxAmount: { type: Number, min: 0, default: 0 },
    total: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['Draft', 'Sent (demo)', 'Paid (demo)', 'Partially Paid (demo)', 'Overdue', 'Cancelled'],
      default: 'Draft',
      index: true,
    },
    lineItems: {
      type: [lineItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Invoice must contain at least one line item.',
      },
    },
    notes: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

// Authoritative server-side subtotal, discount, GST, and total calculation
invoiceSchema.pre('validate', function computeServerTotals() {
  let subtotal = 0;
  this.lineItems = (this.lineItems || []).map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const lineTotal = qty * price;
    subtotal += lineTotal;
    return {
      ...item.toObject?.() ?? item,
      quantity: qty,
      unitPrice: price,
      lineTotal,
    };
  });

  const safeDiscount = Math.max(0, Math.min(Number(this.discount) || 0, subtotal));
  const taxable = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, Math.min(Number(this.taxRate) || 0, 28));
  const taxAmount = Math.round((taxable * safeTaxRate) / 100);

  this.discount = safeDiscount;
  this.taxRate = safeTaxRate;
  this.subtotal = subtotal;
  this.taxAmount = taxAmount;
  this.total = taxable + taxAmount;
});

export const Invoice = mongoose.model('Invoice', invoiceSchema);
