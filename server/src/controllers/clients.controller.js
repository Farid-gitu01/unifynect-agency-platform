import { Client } from '../models/Client.model.js';
import { createCrudController } from './crudFactory.js';

export const clientsController = createCrudController({
  Model: Client,
  codePrefix: 'CL',
  codeStart: 101,
  entityName: 'Client',
  searchFields: ['code', 'fullName', 'companyName', 'email', 'location'],
  filterFields: ['status', 'businessCategory'],
  allowedSortFields: ['createdAt', 'code', 'companyName', 'status'],
  beforeSave(payload, req, existing) {
    if (!existing && req.user) {
      return { ...payload, createdBy: req.user._id };
    }
    return payload;
  },
});
