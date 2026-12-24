import { Task } from '../models/Task.model.js';
import { Project } from '../models/Project.model.js';
import { User } from '../models/User.model.js';
import { AppError } from '../utils/AppError.js';
import { createCrudController } from './crudFactory.js';

export const tasksController = createCrudController({
  Model: Task,
  codePrefix: 'TSK',
  codeStart: 401,
  entityName: 'Task',
  searchFields: ['code', 'title', 'description'],
  filterFields: ['projectId', 'assigneeId', 'priority', 'status'],
  allowedSortFields: ['createdAt', 'code', 'dueDate', 'priority', 'status'],
  async beforeSave(payload) {
    if (payload.projectId) {
      const projExists = await Project.exists({ _id: payload.projectId });
      if (!projExists) {
        throw new AppError('Referenced project does not exist.', 400, 'INVALID_REFERENCE');
      }
    }
    if (payload.assigneeId) {
      const userExists = await User.exists({ _id: payload.assigneeId });
      if (!userExists) {
        throw new AppError('Referenced assignee does not exist.', 400, 'INVALID_REFERENCE');
      }
    }
    return payload;
  },
});
