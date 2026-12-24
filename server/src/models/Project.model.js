import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const activityItemSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
    category: {
      type: String,
      enum: ['Website Design & Development', 'Website Redesign'],
      default: 'Website Design & Development',
    },
    startDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    deadline: { type: String, required: true },
    budget: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['Planning', 'In Progress', 'On Hold', 'Review', 'Completed', 'Cancelled'],
      default: 'Planning',
      index: true,
    },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    description: { type: String, trim: true, default: '' },
    activityHistory: { type: [activityItemSchema], default: [] },
    assignedStaffIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  defaultSchemaOptions
);

export const Project = mongoose.model('Project', projectSchema);
