import mongoose from 'mongoose';
import { defaultSchemaOptions } from './helpers.js';

// Metadata only — never store image, video, or document binaries in MongoDB
const fileSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Documents', 'Images', 'Designs', 'Contracts', 'Invoices', 'Other'],
      default: 'Documents',
      index: true,
    },
    clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', default: null, index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    size: { type: Number, min: 0, default: 0 },
    mimeType: { type: String, trim: true, default: 'application/octet-stream' },
    cloudinaryPublicId: { type: String, trim: true, default: null, index: true },
    cloudinaryResourceType: { type: String, trim: true, default: 'raw' },
    secureUrl: { type: String, trim: true, default: null },
    storageProvider: {
      type: String,
      enum: ['cloudinary', 'seed_metadata'],
      default: 'cloudinary',
    },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    uploadedByName: { type: String, trim: true, default: '' },
    uploadedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    description: { type: String, trim: true, default: '' },
    previewText: { type: String, default: null },
  },
  defaultSchemaOptions
);

export const FileRecord = mongoose.model('File', fileSchema);
