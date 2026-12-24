import { z } from 'zod';
import { Project } from '../models/Project.model.js';
import { Client } from '../models/Client.model.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createCrudController } from './crudFactory.js';

export const activityBodySchema = z.object({
  text: z.string().trim().min(1, 'Activity update text is required.'),
});

const baseProjectCrud = createCrudController({
  Model: Project,
  codePrefix: 'PRJ',
  codeStart: 301,
  entityName: 'Project',
  searchFields: ['code', 'name', 'description'],
  filterFields: ['status', 'category', 'clientId'],
  allowedSortFields: ['createdAt', 'code', 'budget', 'progress', 'deadline', 'status'],
  async beforeSave(payload, req, existing) {
    if (payload.clientId) {
      const clientExists = await Client.exists({ _id: payload.clientId });
      if (!clientExists) {
        throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
      }
    }
    if (!existing) {
      return {
        ...payload,
        activityHistory: [
          {
            date: new Date().toISOString().slice(0, 10),
            text: 'Project created in Unifynect database.',
            authorId: req.user._id,
          },
        ],
      };
    }
    return payload;
  },
});

export const projectsController = {
  ...baseProjectCrud,

  addActivity: asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found.', 404, 'NOT_FOUND');
    }
    project.activityHistory.unshift({
      date: new Date().toISOString().slice(0, 10),
      text: req.body.text,
      authorId: req.user._id,
    });
    await project.save();
    res.status(200).json({ success: true, data: project.toJSON() });
  }),
};
