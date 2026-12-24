import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const proposalSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    leadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Lead', default: null, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    servicesIncluded: { type: [String], default: ['Website Design & Development'] },
    scope: { type: String, required: true, trim: true },
    deliverables: { type: [String], default: [] },
    estimatedBudget: { type: Number, min: 0, default: 0 },
    timeline: { type: String, trim: true, default: '' },
    terms: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['Draft', 'Sent (demo)', 'Viewed (demo)', 'Accepted (demo)', 'Rejected (demo)', 'Expired'],
      default: 'Draft',
      index: true,
    },
    createdAtDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  defaultSchemaOptions
);

export const Proposal = mongoose.model('Proposal', proposalSchema);
