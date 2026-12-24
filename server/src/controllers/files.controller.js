import { z } from 'zod';
import { FileRecord } from '../models/File.model.js';
import { Client } from '../models/Client.model.js';
import { Project } from '../models/Project.model.js';
import { generateNextCode } from '../models/helpers.js';
import {
  createSignedUploadParams,
  deleteCloudinaryAsset,
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/pagination.js';

export const registerFileMetadataSchema = z.object({
  name: z.string().trim().min(1, 'File name is required.'),
  category: z.enum(['Documents', 'Images', 'Designs', 'Contracts', 'Invoices', 'Other']).default('Documents'),
  clientId: z.string().nullable().optional().default(null),
  projectId: z.string().nullable().optional().default(null),
  size: z.coerce.number().min(0).default(0),
  mimeType: z.string().optional().default('application/octet-stream'),
  cloudinaryPublicId: z.string().trim().min(1, 'Cloudinary public ID is required.'),
  cloudinaryResourceType: z.enum(['image', 'raw', 'video']).default('raw'),
  secureUrl: z.string().url('Valid Cloudinary secure URL is required.'),
  description: z.string().optional().default(''),
});

async function validateFileRefs(clientId, projectId) {
  if (clientId) {
    const ok = await Client.exists({ _id: clientId });
    if (!ok) throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
  }
  if (projectId) {
    const ok = await Project.exists({ _id: projectId });
    if (!ok) throw new AppError('Referenced project does not exist.', 400, 'INVALID_REFERENCE');
  }
}

export const filesController = {
  list: asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
    if (req.query.clientId && req.query.clientId !== 'All') filter.clientId = req.query.clientId;
    if (req.query.projectId && req.query.projectId !== 'All') filter.projectId = req.query.projectId;
    if (req.query.q) {
      const regex = new RegExp(escapeRegex(req.query.q), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { code: regex }];
    }

    const files = await FileRecord.find(filter).sort('-createdAt');
    res.status(200).json({
      success: true,
      data: files.map((f) => f.toJSON()),
      meta: { cloudinaryConfigured: isCloudinaryConfigured() },
    });
  }),

  getUploadSignature: asyncHandler(async (_req, res) => {
    const params = createSignedUploadParams();
    res.status(200).json({ success: true, data: params });
  }),

  uploadViaServer: asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new AppError('No file provided in multipart field "file".', 400, 'FILE_REQUIRED');
    }

    const clientId = req.body.clientId || null;
    const projectId = req.body.projectId || null;
    await validateFileRefs(clientId, projectId);

    const cloudResult = await uploadBufferToCloudinary(req.file.buffer, {
      resourceType: 'auto',
    });

    const code = await generateNextCode(FileRecord, 'FIL', 901);
    const created = await FileRecord.create({
      code,
      name: (req.body.name || req.file.originalname).trim(),
      category: req.body.category || 'Documents',
      clientId,
      projectId,
      size: req.file.size,
      mimeType: req.file.mimetype || 'application/octet-stream',
      cloudinaryPublicId: cloudResult.public_id,
      cloudinaryResourceType: cloudResult.resource_type || 'raw',
      secureUrl: cloudResult.secure_url,
      storageProvider: 'cloudinary',
      uploadedBy: req.user._id,
      uploadedByName: req.user.name,
      uploadedAt: new Date().toISOString().slice(0, 10),
      description: req.body.description || '',
    });

    res.status(201).json({ success: true, data: created.toJSON() });
  }),

  registerMetadata: asyncHandler(async (req, res) => {
    await validateFileRefs(req.body.clientId, req.body.projectId);
    const code = await generateNextCode(FileRecord, 'FIL', 901);
    const created = await FileRecord.create({
      ...req.body,
      code,
      storageProvider: 'cloudinary',
      uploadedBy: req.user._id,
      uploadedByName: req.user.name,
      uploadedAt: new Date().toISOString().slice(0, 10),
    });
    res.status(201).json({ success: true, data: created.toJSON() });
  }),

  remove: asyncHandler(async (req, res) => {
    const file = await FileRecord.findById(req.params.id);
    if (!file) {
      throw new AppError('File record not found.', 404, 'NOT_FOUND');
    }

    const isElevated = ['Admin', 'Manager'].includes(req.user.role);
    const isOwner = file.uploadedBy && file.uploadedBy.toString() === req.user._id.toString();
    if (!isElevated && !isOwner) {
      throw new AppError('Only Admin, Manager, or the file uploader can delete this file.', 403, 'FORBIDDEN');
    }

    if (file.storageProvider === 'cloudinary' && file.cloudinaryPublicId) {
      await deleteCloudinaryAsset(file.cloudinaryPublicId, file.cloudinaryResourceType);
    }

    await file.deleteOne();
    res.status(200).json({ success: true, data: { deletedId: req.params.id } });
  }),
};
