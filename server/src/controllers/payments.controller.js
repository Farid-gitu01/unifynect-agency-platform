import { Payment } from '../models/Payment.model.js';
import { Invoice } from '../models/Invoice.model.js';
import { AppError } from '../utils/AppError.js';
import { createCrudController } from './crudFactory.js';

export const paymentsController = createCrudController({
  Model: Payment,
  codePrefix: 'PAY',
  codeStart: 801,
  entityName: 'Payment',
  searchFields: ['code', 'transactionRef', 'method', 'notes'],
  filterFields: ['status', 'invoiceId', 'clientId'],
  allowedSortFields: ['createdAt', 'code', 'amount', 'paymentDate', 'status'],
  async beforeSave(payload) {
    if (payload.invoiceId) {
      const invoice = await Invoice.findById(payload.invoiceId);
      if (!invoice) {
        throw new AppError('Referenced invoice does not exist.', 400, 'INVALID_REFERENCE');
      }
      return {
        ...payload,
        clientId: payload.clientId || invoice.clientId,
        projectId: payload.projectId !== undefined ? payload.projectId : invoice.projectId,
      };
    }
    return payload;
  },
});
