import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

const portfolioSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Business Website', 'E-Commerce Website', 'Portfolio Website', 'Agency Website'],
      default: 'Business Website',
      index: true,
    },
    description: { type: String, required: true, trim: true },
    coverTheme: { type: String, trim: true, default: 'lime' },
    coverImageUrl: { type: String, trim: true, default: null },
    techStack: { type: [String], default: [] },
    completionDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    projectUrl: { type: String, trim: true, default: '' },
    featured: { type: Boolean, default: false },
    published: { type: Boolean, default: true, index: true },
    isDemoShowcase: { type: Boolean, default: true },
  },
  defaultSchemaOptions
);

export const Portfolio = mongoose.model('Portfolio', portfolioSchema);
