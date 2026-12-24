import { Proposal } from '../models/Proposal.model.js';
import { Client } from '../models/Client.model.js';
import { Lead } from '../models/Lead.model.js';
import { AppError } from '../utils/AppError.js';
import { createCrudController } from './crudFactory.js';

export const proposalsController = createCrudController({
  Model: Proposal,
  codePrefix: 'PRP',
  codeStart: 501,
  entityName: 'Proposal',
  searchFields: ['code', 'title', 'scope'],
  filterFields: ['status', 'clientId', 'leadId'],
  allowedSortFields: ['createdAt', 'code', 'estimatedBudget', 'status'],
  async beforeSave(payload) {
    if (payload.clientId) {
      const ok = await Client.exists({ _id: payload.clientId });
      if (!ok) throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
    }
    if (payload.leadId) {
      const ok = await Lead.exists({ _id: payload.leadId });
      if (!ok) throw new AppError('Referenced lead does not exist.', 400, 'INVALID_REFERENCE');
    }
    return payload;
  },
});
