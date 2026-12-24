import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const taskSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Urgent'],
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['To Do', 'In Progress', 'Review', 'Completed'],
      default: 'To Do',
      index: true,
    },
    dueDate: { type: String, required: true },
    description: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

export const Task = mongoose.model('Task', taskSchema);
