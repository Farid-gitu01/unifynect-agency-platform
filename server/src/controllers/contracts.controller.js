import { Contract } from '../models/Contract.model.js';
import { Client } from '../models/Client.model.js';
import { Project } from '../models/Project.model.js';
import { AppError } from '../utils/AppError.js';
import { createCrudController } from './crudFactory.js';

export const contractsController = createCrudController({
  Model: Contract,
  codePrefix: 'CTR',
  codeStart: 601,
  entityName: 'Contract',
  searchFields: ['code', 'title', 'terms'],
  filterFields: ['status', 'clientId', 'projectId'],
  allowedSortFields: ['createdAt', 'code', 'value', 'endDate', 'status'],
  async beforeSave(payload) {
    if (payload.clientId) {
      const ok = await Client.exists({ _id: payload.clientId });
      if (!ok) throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
    }
    if (payload.projectId) {
      const ok = await Project.exists({ _id: payload.projectId });
      if (!ok) throw new AppError('Referenced project does not exist.', 400, 'INVALID_REFERENCE');
    }
    return payload;
  },
});
