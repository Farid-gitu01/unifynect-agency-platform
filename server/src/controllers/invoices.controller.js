import { Invoice } from '../models/Invoice.model.js';
import { Client } from '../models/Client.model.js';
import { Project } from '../models/Project.model.js';
import { generateNextCode } from '../models/helpers.js';
import { AppError } from '../utils/AppError.js';
import { createCrudController } from './crudFactory.js';

export const invoicesController = createCrudController({
  Model: Invoice,
  codePrefix: 'INV',
  codeStart: 1,
  entityName: 'Invoice',
  searchFields: ['invoiceNumber', 'code', 'notes'],
  filterFields: ['status', 'clientId', 'projectId'],
  allowedSortFields: ['createdAt', 'invoiceNumber', 'issueDate', 'dueDate', 'total', 'status'],
  async beforeSave(payload, _req, existing) {
    if (payload.clientId) {
      const ok = await Client.exists({ _id: payload.clientId });
      if (!ok) throw new AppError('Referenced client does not exist.', 400, 'INVALID_REFERENCE');
    }
    if (payload.projectId) {
      const ok = await Project.exists({ _id: payload.projectId });
      if (!ok) throw new AppError('Referenced project does not exist.', 400, 'INVALID_REFERENCE');
    }
    if (!existing && !payload.invoiceNumber) {
      const year = new Date().getFullYear();
      const count = await Invoice.countDocuments();
      let seq = count + 1;
      let candidate = `UNF-${year}-${String(seq).padStart(3, '0')}`;
      while (await Invoice.exists({ invoiceNumber: candidate })) {
        seq += 1;
        candidate = `UNF-${year}-${String(seq).padStart(3, '0')}`;
      }
      payload.invoiceNumber = candidate;
      payload.code = await generateNextCode(Invoice, 'INV', 1);
    }
    return payload;
  },
});
