import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const calendarEventSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['Client Meeting', 'Project Deadline', 'Follow-up', 'Internal Task', 'Other'],
      default: 'Client Meeting',
      index: true,
    },
    date: { type: String, required: true, index: true },
    time: { type: String, default: '11:00' },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    description: { type: String, trim: true, default: '' },
  },
  defaultSchemaOptions
);

export const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);
